import { api } from "./api.js";

export const userService = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") qs.set(k, v);
    }
    const q = qs.toString();
    return api.getPaged(`/users${q ? `?${q}` : ""}`);
  },
  getById: (id) => api.get(`/users/${id}`),
  create: (payload) => api.post("/users", payload),
  update: (id, payload) => api.patch(`/users/${id}`, payload),
  delete: (id) => api.delete(`/users/${id}`),
  setRoles: (id, roles) => api.put(`/users/${id}/roles`, { roles }),
  // In frontend/src/services/user.service.js
  updateMe: (payload) => api.patch("/users/me", payload),
  deleteMe: () => api.delete("/users/me"),
};
