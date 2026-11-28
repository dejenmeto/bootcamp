import { api } from "./api.js";

const toQuery = (params) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const batchService = {
  list: (params = {}) => api.getPaged(`/batches${toQuery(params)}`),
  getById: (id) => api.get(`/batches/${id}`),
  create: (payload) => api.post("/batches", payload),
  update: (id, payload) => api.patch(`/batches/${id}`, payload),
  delete: (id) => api.delete(`/batches/${id}`),

  // enrollments
  listEnrollments: (id) => api.get(`/batches/${id}/enrollments`),
  enroll: (id, userId) =>
    api.post(`/batches/${id}/enrollments`, { user_id: userId }),
  removeEnrollment: (id, enrollmentId) =>
    api.delete(`/batches/${id}/enrollments/${enrollmentId}`),

  // transfers
  transfer: (payload) => api.post("/batches/transfers", payload),

  // staff
  listStaff: (id) => api.get(`/batches/${id}/staff`),
  assignStaff: (id, userId, assignmentType) =>
    api.post(`/batches/${id}/staff`, {
      user_id: userId,
      assignment_type: assignmentType,
    }),
  endStaff: (id, assignmentId) =>
    api.delete(`/batches/${id}/staff/${assignmentId}`),

  // groups
  listGroups: (id) => api.get(`/batches/${id}/groups`),
  createGroup: (id, payload) => api.post(`/batches/${id}/groups`, payload),
  listGroupMembers: (id, groupId) =>
    api.get(`/batches/${id}/groups/${groupId}/members`),
  addGroupMember: (id, groupId, userId) =>
    api.post(`/batches/${id}/groups/${groupId}/members`, { user_id: userId }),
  removeGroupMember: (id, groupId, membershipId) =>
    api.delete(`/batches/${id}/groups/${groupId}/members/${membershipId}`),
  getEvaluationWeeks: (batchId) =>
    api.get(`/batches/${batchId}/evaluations/weeks`),
  getEvaluationGrid: (batchId, weekId) =>
    api.get(`/batches/${batchId}/evaluations/grid?weekId=${weekId}`),
  getEvaluationGroups: (batchId) =>
    api.get(`/batches/${batchId}/evaluations/groups`),
};
