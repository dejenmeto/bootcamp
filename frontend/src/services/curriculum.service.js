import { api } from "./api.js";

export const curriculumService = {
  // versions
  listVersions: (programId) =>
    api.get(`/programs/${programId}/curriculum-versions`),
  getVersion: (programId, versionId) =>
    api.get(`/programs/${programId}/curriculum-versions/${versionId}`),
  createVersion: (programId, payload) =>
    api.post(`/programs/${programId}/curriculum-versions`, payload),
  updateVersion: (programId, versionId, payload) =>
    api.patch(
      `/programs/${programId}/curriculum-versions/${versionId}`,
      payload,
    ),
  publishVersion: (programId, versionId) =>
    api.post(`/programs/${programId}/curriculum-versions/${versionId}/publish`),
  archiveVersion: (programId, versionId) =>
    api.post(`/programs/${programId}/curriculum-versions/${versionId}/archive`),
  deleteVersion: (programId, versionId) =>
    api.delete(`/programs/${programId}/curriculum-versions/${versionId}`),

  // tree
  getTree: (versionId) => api.get(`/curriculum-versions/${versionId}/tree`),

  // phases
  createPhase: (versionId, payload) =>
    api.post(`/curriculum-versions/${versionId}/phases`, payload),
  updatePhase: (versionId, phaseId, payload) =>
    api.patch(`/curriculum-versions/${versionId}/phases/${phaseId}`, payload),
  deletePhase: (versionId, phaseId) =>
    api.delete(`/curriculum-versions/${versionId}/phases/${phaseId}`),

  // weeks
  createWeek: (phaseId, payload) =>
    api.post(`/curriculum-phases/${phaseId}/weeks`, payload),
  updateWeek: (phaseId, weekId, payload) =>
    api.patch(`/curriculum-phases/${phaseId}/weeks/${weekId}`, payload),
  deleteWeek: (phaseId, weekId) =>
    api.delete(`/curriculum-phases/${phaseId}/weeks/${weekId}`),

  // sessions
  createSession: (weekId, payload) =>
    api.post(`/curriculum-weeks/${weekId}/sessions`, payload),
  updateSession: (weekId, sessionId, payload) =>
    api.patch(`/curriculum-weeks/${weekId}/sessions/${sessionId}`, payload),
  deleteSession: (weekId, sessionId) =>
    api.delete(`/curriculum-weeks/${weekId}/sessions/${sessionId}`),

  // lessons
  createLesson: (sessionId, payload) =>
    api.post(`/curriculum-sessions/${sessionId}/lessons`, payload),
  updateLesson: (sessionId, lessonId, payload) =>
    api.patch(`/curriculum-sessions/${sessionId}/lessons/${lessonId}`, payload),
  deleteLesson: (sessionId, lessonId) =>
    api.delete(`/curriculum-sessions/${sessionId}/lessons/${lessonId}`),
  getLessonById: (lessonId) => api.get(`/curriculum-lessons/${lessonId}`),
};
