import { apiClient, setInMemoryAccessToken } from "./api.js";

function extractError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || "").filter(Boolean).join("; ") || fallback;
  }
  return fallback;
}

export async function registerUser(payload) {
  try {
    const res = await apiClient.post("/api/auth/register", payload);
    if (res.data?.access_token) {
      setInMemoryAccessToken(res.data.access_token);
    }
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Registration failed. Please check your details."));
  }
}

export async function loginUser({ email, password, remember_me = false }) {
  try {
    const res = await apiClient.post("/api/auth/login", {
      email,
      password,
      remember_me,
    });
    if (res.data?.access_token) {
      setInMemoryAccessToken(res.data.access_token);
    }
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Invalid email or password."));
  }
}

export async function logoutUser() {
  try {
    await apiClient.post("/api/auth/logout");
  } catch {
    // Ignore network errors during logout cleanup
  } finally {
    setInMemoryAccessToken("");
  }
}

export async function refreshAuthSession() {
  const res = await apiClient.post("/api/auth/refresh");
  if (res.data?.access_token) {
    setInMemoryAccessToken(res.data.access_token);
  }
  return res.data;
}

export async function fetchAuthMe() {
  const res = await apiClient.get("/api/auth/me");
  return res.data;
}

export async function requestPasswordReset(email) {
  try {
    const res = await apiClient.post("/api/auth/forgot-password", { email });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to request password reset."));
  }
}

export async function resetPasswordWithToken({
  token,
  new_password,
  confirm_password,
}) {
  try {
    const res = await apiClient.post("/api/auth/reset-password", {
      token,
      new_password,
      confirm_password,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to reset password."));
  }
}
