import { api } from "./api.js";

export const roleService = {
  list: () => api.get("/roles"),
  getById: (id) => api.get(`/roles/${id}`),
  setPermissions: (id, permissions) =>
    api.put(`/roles/${id}/permissions`, { permissions }),
};

export const permissionService = {
  list: () => api.get("/permissions"),
};
