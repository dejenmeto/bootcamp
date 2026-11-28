import { api } from "./api.js";

const toQuery = (params) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const admissionService = {
  // public / applicant
  getPublicProgram: (code) => api.get(`/apply/programs/${code}`),
  submit: (code, payload) => api.post(`/apply/programs/${code}/apply`, payload),
  myApplications: () => api.get("/apply/my-applications"),

  // admin
  list: (params = {}) => api.getPaged(`/admissions${toQuery(params)}`),
  getById: (id) => api.get(`/admissions/${id}`),
  review: (id, decision, comments) =>
    api.post(`/admissions/${id}/review`, { decision, comments }),
  approveAndEnroll: (id, batchId, comments) =>
    api.post(`/admissions/${id}/enroll`, { batch_id: batchId, comments }),
};
