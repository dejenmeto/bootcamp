import { api } from "./api.js";

const toQuery = (params) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const programService = {
  list: (params = {}) => api.getPaged(`/programs${toQuery(params)}`),
  getById: (id) => api.get(`/programs/${id}`),
  create: (payload) => api.post("/programs", payload),
  update: (id, payload) => api.patch(`/programs/${id}`, payload),
  setStatus: (id, status) => api.patch(`/programs/${id}/status`, { status }),
  delete: (id) => api.delete(`/programs/${id}`),
};

export const categoryService = {
  list: () => api.get("/program-categories"),
  create: (payload) => api.post("/program-categories", payload),
  update: (id, payload) => api.patch(`/program-categories/${id}`, payload),
  delete: (id) => api.delete(`/program-categories/${id}`),
};
