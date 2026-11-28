import { api } from "./api.js";

export const progressionService = {
  // student
  myProgress: (batchId) => api.get(`/learning/batches/${batchId}/progress`),
  recomputeMyProgress: (batchId) =>
    api.post(`/learning/batches/${batchId}/progress/recompute`),

  // instructor
  batchOverview: (batchId) => api.get(`/batches/${batchId}/progress`),
  unlockPhase: (batchId, userId, phaseId, reason) =>
    api.post(
      `/batches/${batchId}/progress/students/${userId}/phases/${phaseId}/unlock`,
      { reason },
    ),
  overridePhase: (batchId, userId, phaseId, { status, reason, notes }) =>
    api.post(
      `/batches/${batchId}/progress/students/${userId}/phases/${phaseId}/override`,
      { status, reason, notes },
    ),
  studentEvents: (batchId, userId) =>
    api.get(`/batches/${batchId}/progress/students/${userId}/events`),
};
