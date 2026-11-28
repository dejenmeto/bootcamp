import { api } from "./api.js";

export const liveSessionService = {
  // batch-scoped
  listByBatch: (batchId) => api.get(`/batches/${batchId}/live-sessions`),
  create: (batchId, payload) =>
    api.post(`/batches/${batchId}/live-sessions`, payload),

  // session-scoped
  getById: (id) => api.get(`/live-sessions/${id}`),
  update: (id, payload) => api.patch(`/live-sessions/${id}`, payload),
  cancel: (id) => api.post(`/live-sessions/${id}/cancel`),
  delete: (id) => api.delete(`/live-sessions/${id}`),

  // attendance
  getAttendance: (id) => api.get(`/live-sessions/${id}/attendance`),
  markAttendance: (id, entries) =>
    api.post(`/live-sessions/${id}/attendance`, { entries }),

  // student
  upcoming: () => api.get("/learning/upcoming-sessions"),
};
