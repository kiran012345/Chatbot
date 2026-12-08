import { apiClient } from "./api.js";

function extractError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || "").filter(Boolean).join("; ") || fallback;
  }
  return fallback;
}

export async function fetchMyProfile() {
  try {
    const res = await apiClient.get("/api/users/me");
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to load user profile."));
  }
}

export async function updateMyProfile(payload) {
  try {
    const res = await apiClient.patch("/api/users/me", payload);
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to update user profile."));
  }
}

export async function changeMyPassword({
  current_password,
  new_password,
  confirm_password,
}) {
  try {
    const res = await apiClient.post("/api/users/change-password", {
      current_password,
      new_password,
      confirm_password,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to change password."));
  }
}

export async function adminListUsers({
  role = "",
  search = "",
  is_active = "",
  page = 1,
  pageSize = 20,
} = {}) {
  try {
    const params = { page, page_size: pageSize };
    if (role) params.role = role;
    if (search.trim()) params.search = search.trim();
    if (is_active !== "") params.is_active = is_active;
    const res = await apiClient.get("/api/admin/users", { params });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to load user accounts."));
  }
}

export async function adminUpdateUserStatus(userId, isActive) {
  try {
    const res = await apiClient.patch(`/api/admin/users/${userId}/status`, {
      is_active: isActive,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to update account status."));
  }
}

export async function adminUpdateUserRole(userId, role) {
  try {
    const res = await apiClient.patch(`/api/admin/users/${userId}/role`, {
      role,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err, "Failed to update user role."));
  }
}
