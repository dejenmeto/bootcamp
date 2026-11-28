import { api } from "./api.js";

const toQuery = (params = {}) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const notificationService = {
  // user
  list: (params = {}) => api.get(`/notifications${toQuery(params)}`),
  unreadCount: () => api.get("/notifications/unread-count"),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.post("/notifications/mark-all-read"),
  getPreferences: () => api.get("/notifications/preferences"),
  updatePreference: (type, payload) =>
    api.patch(`/notifications/preferences/${type}`, payload),

  // admin
  broadcast: (payload) => api.post("/admin/notifications/broadcast", payload),
  listAudit: (params = {}) => api.get(`/admin/audit${toQuery(params)}`),
};
