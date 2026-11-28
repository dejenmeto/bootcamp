import { api } from "./api.js";

export const assessmentService = {
  // phase-scoped
  listForPhase: (phaseId) =>
    api.get(`/curriculum-phases/${phaseId}/assessments`),
  createForPhase: (phaseId, payload) =>
    api.post(`/curriculum-phases/${phaseId}/assessments`, payload),

  // assessment
  getById: (id) => api.get(`/assessments/${id}`),
  update: (id, payload) => api.patch(`/assessments/${id}`, payload),
  publish: (id) => api.post(`/assessments/${id}/publish`),
  close: (id) => api.post(`/assessments/${id}/close`),
  delete: (id) => api.delete(`/assessments/${id}`),

  // questions
  addQuestion: (assessmentId, payload) =>
    api.post(`/assessments/${assessmentId}/questions`, payload),
  updateQuestion: (assessmentId, questionId, payload) =>
    api.patch(`/assessments/${assessmentId}/questions/${questionId}`, payload),
  deleteQuestion: (assessmentId, questionId) =>
    api.delete(`/assessments/${assessmentId}/questions/${questionId}`),

  // assignments
  assignToBatch: (assessmentId, payload) =>
    api.post(`/assessments/${assessmentId}/assignments`, payload),
  listAssignments: (assessmentId) =>
    api.get(`/assessments/${assessmentId}/assignments`),

  // attempts (instructor)
  listAttempts: (assessmentId) =>
    api.get(`/assessments/${assessmentId}/attempts`),
  getAttemptForGrading: (attemptId) =>
    api.get(`/assessments/attempts/${attemptId}`),
  gradeAnswer: (attemptId, answerId, payload) =>
    api.patch(
      `/assessments/attempts/${attemptId}/answers/${answerId}/grade`,
      payload,
    ),
  listAll: (params = {}) =>
    api.get(`/assessments/all?${new URLSearchParams(params)}`),
  finalizeGrading: (attemptId) =>
    api.post(`/assessments/attempts/${attemptId}/finalize`),
};

// At the bottom of the existing file:

export const studentAssessmentService = {
  listMine: (batchId) => api.get(`/learning/batches/${batchId}/assessments`),
  start: (batchId, assessmentId) =>
    api.post(`/learning/batches/${batchId}/assessments/${assessmentId}/start`),
  submit: (batchId, attemptId, answers) =>
    api.post(
      `/learning/batches/${batchId}/assessments/attempts/${attemptId}/submit`,
      {
        answers,
      },
    ),
  getMyAttempt: (batchId, attemptId) =>
    api.get(`/learning/batches/${batchId}/assessments/attempts/${attemptId}`),
};
