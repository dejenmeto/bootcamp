import { api } from "./api.js";

export const learningService = {
  myBatches: () => api.get("/learning/batches"),

  getBatchDetail: (batchId) => api.get(`/learning/batches/${batchId}`),

  getCurriculum: (batchId) =>
    api.get(`/learning/batches/${batchId}/curriculum`),

  getLesson: (batchId, lessonId) =>
    api.get(`/learning/batches/${batchId}/lessons/${lessonId}`),

  markComplete: (batchId, lessonId) =>
    api.post(`/learning/batches/${batchId}/lessons/${lessonId}/complete`),

  markInProgress: (batchId, lessonId) =>
    api.post(`/learning/batches/${batchId}/lessons/${lessonId}/in-progress`),
  getLessonChecklists: (batchId, lessonId) =>
    api.get(`/learning/batches/${batchId}/lessons/${lessonId}/checklists`),
};
