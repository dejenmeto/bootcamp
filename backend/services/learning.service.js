import { learningRepository } from "../repositories/learning.repository.js";
import { batchRepository } from "../repositories/batch.repository.js";
import { AppError } from "../utils/app-error.js";
import { signFileUrl } from "../utils/signed-url.js";

/**
 * Enrich resources with signed URLs so browser-native media requests
 * (<iframe>, <img>, <video>) work without needing to attach Bearer tokens.
 */
function enrichResources(resources) {
  if (!resources) return resources;
  return resources.map((r) => ({
    ...r,
    signed_url: r.file_id ? signFileUrl(r.file_id) : null,
  }));
}

export const learningService = {
  async myBatches(userId) {
    return learningRepository.listMyBatches(userId);
  },

  async getBatchDetail(userId, batchId) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment)
      throw AppError.forbidden("You are not enrolled in this batch");

    const batch = await batchRepository.findById(batchId);
    if (!batch) throw AppError.notFound("Batch not found");

    const overview = await learningRepository.getBatchOverview(batchId, userId);
    return { batch, enrollment, overview };
  },

  async getCurriculum(userId, batchId) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment)
      throw AppError.forbidden("You are not enrolled in this batch");

    const tree = await learningRepository.getCurriculumTreeForBatch(batchId);
    if (!tree) throw AppError.notFound("No curriculum for this batch");

    const progress = await learningRepository.getProgressForBatch(
      batchId,
      userId,
    );
    const phaseCompletion = await learningRepository.getPhaseCompletionForBatch(
      batchId,
      userId,
    );

    // Enrich tree with progress
    const enrichedPhases = tree.phases.map((phase) => {
      const phaseProg = phaseCompletion.get(phase.id) ?? {
        status: "in_progress",
        completion_percent: 0,
      };
      const weeks = phase.weeks.map((week) => ({
        ...week,
        sessions: week.sessions.map((session) => ({
          ...session,
          lessons: session.lessons.map((lesson) => ({
            ...lesson,
            progress: progress.get(lesson.id) ?? {
              status: "not_started",
              progress_percent: 0,
            },
          })),
        })),
      }));
      return { ...phase, ...phaseProg, weeks };
    });

    return { ...tree, phases: enrichedPhases };
  },

  async getLesson(userId, batchId, lessonId) {
    const lesson = await learningRepository.getLessonWithAccess(
      userId,
      batchId,
      lessonId,
    );
    if (!lesson) throw AppError.notFound("Lesson not found or not accessible");

    const rawResources =
      await learningRepository.getResourcesForLesson(lessonId);
    const resources = enrichResources(rawResources);

    const progress = await learningRepository.getLessonProgress(
      batchId,
      userId,
      lessonId,
    );

    // Auto-mark "in_progress" on first view (doesn't touch completed status)
    if (!progress || progress.status === "not_started") {
      await learningRepository.upsertLessonProgress({
        batchId,
        userId,
        lessonId,
        status: "in_progress",
      });
      await learningRepository.logActivity({
        batchId,
        userId,
        action: "viewed_lesson",
        entityType: "lesson",
        entityId: lessonId,
      });
    }

    return { lesson, resources, progress };
  },

  async markComplete(userId, batchId, lessonId) {
    const lesson = await learningRepository.getLessonWithAccess(
      userId,
      batchId,
      lessonId,
    );
    if (!lesson) throw AppError.notFound("Lesson not found or not accessible");

    const progress = await learningRepository.upsertLessonProgress({
      batchId,
      userId,
      lessonId,
      status: "completed",
    });

    await learningRepository.logActivity({
      batchId,
      userId,
      action: "completed_lesson",
      entityType: "lesson",
      entityId: lessonId,
    });

    // Legacy per-phase completion (percent only)
    const phaseCompletion =
      await learningRepository.computeAndUpdatePhaseCompletion(
        batchId,
        userId,
        lesson.phase_id,
      );

    // Fire-and-forget: full progression recompute (unlocks next phase)
    // Don't block the HTTP response if this fails — user still sees lesson as complete.
    import("./progression.service.js")
      .then(({ progressionService }) => {
        progressionService.recomputeAllPhases(batchId, userId).catch((err) => {
          console.error(
            "[progression] auto-recompute failed after lesson complete:",
            err.message,
          );
        });
      })
      .catch((err) => {
        console.error("[progression] import failed:", err.message);
      });

    return { progress, phaseCompletion };
  },

  async markInProgress(userId, batchId, lessonId) {
    const lesson = await learningRepository.getLessonWithAccess(
      userId,
      batchId,
      lessonId,
    );
    if (!lesson) throw AppError.notFound("Lesson not found or not accessible");

    return learningRepository.upsertLessonProgress({
      batchId,
      userId,
      lessonId,
      status: "in_progress",
    });
  },
};
