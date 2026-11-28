import { api } from "./api.js";

const toQuery = (params = {}) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const projectService = {
  // Instructor/admin
  listForProgram: (programId) => api.get(`/programs/${programId}/projects`),
  getById: (id) => api.get(`/projects/${id}`),
  create: (programId, payload) =>
    api.post(`/programs/${programId}/projects`, payload),
  update: (id, payload) => api.patch(`/projects/${id}`, payload),
  publish: (id) => api.post(`/projects/${id}/publish`),
  close: (id) => api.post(`/projects/${id}/close`),
  delete: (id) => api.delete(`/projects/${id}`),
  addMilestone: (id, payload) =>
    api.post(`/projects/${id}/milestones`, payload),
  deleteMilestone: (id, milestoneId) =>
    api.delete(`/projects/${id}/milestones/${milestoneId}`),
  assignToBatch: (id, payload) =>
    api.post(`/projects/${id}/assignments`, payload),
  listSubmissions: (id) => api.get(`/projects/${id}/submissions`),
  getSubmission: (projectId, submissionId) =>
    api.get(`/projects/${projectId}/submissions/${submissionId}`),
  reviewSubmission: (projectId, submissionId, payload) =>
    api.post(
      `/projects/${projectId}/submissions/${submissionId}/reviews`,
      payload,
    ),

  // Student
  listMyProjects: (batchId) => api.get(`/learning/batches/${batchId}/projects`),
  listMySubmissions: (batchId, projectId) =>
    api.get(`/learning/batches/${batchId}/projects/${projectId}/submissions`),
  submit: (batchId, projectId, payload) =>
    api.post(
      `/learning/batches/${batchId}/projects/${projectId}/submissions`,
      payload,
    ),
};
