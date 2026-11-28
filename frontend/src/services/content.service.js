import { api, getAccessToken } from "./api.js";

const BASE = import.meta.env.VITE_API_BASE ?? "/api";

export const contentService = {
  // ===== files =====
  async uploadFile(file) {
    const form = new FormData();
    form.append("file", file);

    const token = getAccessToken();
    const res = await fetch(`${BASE}/files`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error(json?.error?.message ?? "Upload failed");
      err.status = res.status;
      throw err;
    }
    return json.data;
  },

  // ===== resources =====
  createResource: (payload) => api.post("/resources", payload),
  getResource: (id) => api.get(`/resources/${id}`),
  updateResource: (id, payload) => api.patch(`/resources/${id}`, payload),
  deleteResource: (id) => api.delete(`/resources/${id}`),

  listLessonResources: (lessonId) =>
    api.get(`/curriculum-lessons/${lessonId}/resources`),
  attachResource: (lessonId, resourceId, options = {}) =>
    api.post(`/curriculum-lessons/${lessonId}/resources`, {
      resource_id: resourceId,
      ...options,
    }),
  detachResource: (lessonId, resourceId) =>
    api.delete(`/curriculum-lessons/${lessonId}/resources/${resourceId}`),
  reorderResources: (lessonId, orderedIds) =>
    api.patch(`/curriculum-lessons/${lessonId}/resources/reorder`, {
      ordered_ids: orderedIds,
    }),

  // ===== checklists =====
  createChecklist: (payload) => api.post("/checklists", payload),
  getChecklist: (id) => api.get(`/checklists/${id}`),
  updateChecklist: (id, payload) => api.patch(`/checklists/${id}`, payload),
  replaceChecklistItems: (id, items) =>
    api.put(`/checklists/${id}/items`, { items }),
  deleteChecklist: (id) => api.delete(`/checklists/${id}`),

  listLessonChecklists: (lessonId) => api.get(`/checklists/lesson/${lessonId}`),
  listPhaseChecklists: (phaseId) => api.get(`/checklists/phase/${phaseId}`),
};
