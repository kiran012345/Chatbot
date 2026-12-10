import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

let inMemoryAccessToken = "";
let refreshPromise = null;

export function setInMemoryAccessToken(token) {
  inMemoryAccessToken = token || "";
}

export function getInMemoryAccessToken() {
  return inMemoryAccessToken;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

const AUTH_SKIP_REFRESH_PATHS = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  "/api/auth/logout",
  "/api/auth/admin/login",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
];

apiClient.interceptors.request.use((config) => {
  if (inMemoryAccessToken && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;
    const url = originalRequest?.url || "";

    const shouldSkip = AUTH_SKIP_REFRESH_PATHS.some((path) =>
      url.includes(path)
    );

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !shouldSkip
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(
              `${API_BASE_URL}/api/auth/refresh`,
              {},
              { withCredentials: true, timeout: 10000 }
            )
            .then((res) => {
              const newTok = res?.data?.access_token || "";
              setInMemoryAccessToken(newTok);
              return newTok;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const refreshedToken = await refreshPromise;
        if (refreshedToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${refreshedToken}`;
          return apiClient(originalRequest);
        }
      } catch {
        setInMemoryAccessToken("");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("coop-auth-expired"));
        }
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Check backend service health and readiness.
 * @returns {Promise<object>} Health payload from FastAPI /health endpoint.
 */
export async function fetchHealthStatus() {
  const response = await apiClient.get("/health");
  return response.data;
}
