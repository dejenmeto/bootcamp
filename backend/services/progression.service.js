import { progressionRepository } from "../repositories/progression.repository.js";
import { batchRepository } from "../repositories/batch.repository.js";
import { learningRepository } from "../repositories/learning.repository.js";
import { AppError } from "../utils/app-error.js";

const DEFAULT_RULES = {
  require_all_lessons: true,
  require_assessments: true,
  require_instructor_review: false,
  min_lessons_percent: 100,
  passing_assessments_required: true,
};

function mergeRules(rules) {
  return { ...DEFAULT_RULES, ...(rules || {}) };
}

/**
 * Compute the status of a phase for a student, based on curriculum content
 * + their progress + completed prerequisite phases.
 *
 * Returns:
 *   { status, completionPercent, requirements, unmet }
 *   status: 'locked' | 'in_progress' | 'pending_review' | 'completed' | 'failed'
 */
async function computePhaseStatus(
  batchId,
  userId,
  phase,
  allPhases,
  completionMap,
) {
  const rules = mergeRules(phase.completion_rules);

  // Rule 1: Previous phase must be completed (unless this is the first phase)
  const priorPhases = allPhases.filter(
    (p) => p.sequence_number < phase.sequence_number,
  );
  const allPriorCompleted = priorPhases.every((p) => {
    const c = completionMap.get(p.id);
    return c && c.status === "completed";
  });

  if (!allPriorCompleted && priorPhases.length > 0) {
    return {
      status: "locked",
      completionPercent: 0,
      requirements: null,
      unmet: ["Previous phase must be completed"],
    };
  }

  // Compute lesson stats
  const lessonStats = await progressionRepository.getPhaseLessonStats(
    batchId,
    userId,
    phase.id,
  );
  const lessonPercent =
    lessonStats.total_required === 0
      ? 100
      : Math.round(
          (lessonStats.completed_required / lessonStats.total_required) * 100,
        );

  // Compute assessment stats
  const assessmentStats = await progressionRepository.getPhaseAssessmentStats(
    batchId,
    userId,
    phase.id,
  );
  const assessmentsPassed = assessmentStats.filter((a) => a.passed).length;
  const totalAssessments = assessmentStats.length;

  // Evaluate requirements
  const unmet = [];

  if (
    rules.require_all_lessons &&
    lessonStats.completed_required < lessonStats.total_required
  ) {
    unmet.push(
      `${lessonStats.total_required - lessonStats.completed_required} lesson(s) remaining`,
    );
  }

  if (
    rules.require_assessments &&
    totalAssessments > 0 &&
    assessmentsPassed < totalAssessments
  ) {
    unmet.push(
      `${totalAssessments - assessmentsPassed} assessment(s) not passed`,
    );
  }

  // Average completion across what's tracked
  const completionPercent = Math.round(
    (lessonPercent +
      (totalAssessments > 0
        ? Math.round((assessmentsPassed / totalAssessments) * 100)
        : 100)) /
      2,
  );

  // All requirements met?
  if (unmet.length === 0) {
    if (rules.require_instructor_review) {
      return {
        status: "pending_review",
        completionPercent: 100,
        requirements: { rules, lessonStats, assessmentStats },
        unmet,
      };
    }
    return {
      status: "completed",
      completionPercent: 100,
      requirements: { rules, lessonStats, assessmentStats },
      unmet: [],
    };
  }

  return {
    status: "in_progress",
    completionPercent,
    requirements: { rules, lessonStats, assessmentStats },
    unmet,
  };
}

export const progressionService = {
  /**
   * Recompute a single phase's status for a user. Writes to phase_completion
   * if the status changed.
   */
  async recomputePhase(batchId, userId, phaseId, performedBy = null) {
    const phases = await progressionRepository.listPhasesForBatch(batchId);
    const phase = phases.find((p) => p.id === phaseId);
    if (!phase) throw AppError.notFound("Phase not found");

    const completionMap = await progressionRepository.getCompletionMap(
      batchId,
      userId,
    );
    const result = await computePhaseStatus(
      batchId,
      userId,
      phase,
      phases,
      completionMap,
    );

    const existing = completionMap.get(phaseId);
    const previousStatus = existing?.status ?? null;

    // Only write if status changed (or first time)
    if (previousStatus !== result.status) {
      const eventType =
        result.status === "completed"
          ? "auto_completed"
          : result.status === "locked"
            ? "blocked"
            : "auto_unlocked";

      await progressionRepository.upsertCompletion({
        batchId,
        userId,
        phaseId,
        status: result.status,
        completionPercent: result.completionPercent,
        unlockReason: result.status !== "locked" ? "auto" : null,
        completionReason:
          result.status === "completed" ? "requirements_met" : null,
        unlockedBy: performedBy,
        completedBy: performedBy,
      });

      await progressionRepository.logEvent({
        batchId,
        userId,
        phaseId,
        eventType,
        reason:
          result.unmet.length > 0
            ? result.unmet.join("; ")
            : "All requirements met",
        performedBy,
        metadata: {
          previous_status: previousStatus,
          new_status: result.status,
        },
      });
    } else {
      // Update percent only
      await progressionRepository.upsertCompletion({
        batchId,
        userId,
        phaseId,
        status: result.status,
        completionPercent: result.completionPercent,
      });
    }
    // Fire phase-unlocked notification (only when transitioning out of 'locked')
    if (previousStatus === "locked" && result.status !== "locked") {
      (async () => {
        try {
          const { notificationService } =
            await import("./notification.service.js");
          const { batchRepository } =
            await import("../repositories/batch.repository.js");
          const batch = await batchRepository.findById(batchId);
          await notificationService.notify({
            userId,
            type: "phase_unlocked",
            data: {
              phaseName: phase.title,
              batchName: batch?.name ?? "your batch",
            },
          });
        } catch (err) {
          console.error("[notify] phase_unlocked failed:", err.message);
        }
      })();
    }
    return {
      phaseId,
      phaseTitle: phase.title,
      sequenceNumber: phase.sequence_number,
      ...result,
    };
  },

  /**
   * Recompute ALL phases for a student. Called after any lesson completion,
   * assessment submission, or manual override.
   */
  async recomputeAllPhases(batchId, userId, performedBy = null) {
    const phases = await progressionRepository.listPhasesForBatch(batchId);
    const results = [];
    for (const phase of phases) {
      const r = await this.recomputePhase(
        batchId,
        userId,
        phase.id,
        performedBy,
      );
      results.push(r);
    }

    // If all phases are now completed, auto-issue a certificate.
    // Fire-and-forget — don't block the recompute response or fail
    // the whole operation if certificate generation fails.
    const allCompleted =
      results.length > 0 && results.every((r) => r.status === "completed");
    if (allCompleted) {
      (async () => {
        try {
          const { batchRepository } =
            await import("../repositories/batch.repository.js");
          const { certificateRepository } =
            await import("../repositories/certificate.repository.js");
          const { certificateService } =
            await import("./certificate.service.js");

          const batch = await batchRepository.findById(batchId);
          if (!batch) {
            console.warn(
              "[certificate] auto-issue skipped: batch not found",
              batchId,
            );
            return;
          }

          // Skip if already issued (idempotent)
          const existing = await certificateRepository.hasIssued(
            userId,
            batch.program_id,
          );
          if (existing) {
            return;
          }

          await certificateService.issueCertificate(
            {
              user_id: userId,
              program_id: batch.program_id,
              batch_id: batchId,
              template_id: null,
            },
            performedBy ?? null,
          );

          console.log(
            `[certificate] auto-issued for user ${userId} · program ${batch.program_id} · batch ${batchId}`,
          );
        } catch (err) {
          console.error("[certificate] auto-issue failed:", err.message);
        }
      })();
    }

    return results;
  },

  /**
   * Full student progress view — phases with computed statuses.
   */
  async getStudentProgress(batchId, userId) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment) throw AppError.forbidden("Not enrolled in this batch");

    const phases = await progressionRepository.listPhasesForBatch(batchId);
    const completionMap = await progressionRepository.getCompletionMap(
      batchId,
      userId,
    );

    const results = [];
    for (const phase of phases) {
      const computed = await computePhaseStatus(
        batchId,
        userId,
        phase,
        phases,
        completionMap,
      );
      results.push({
        phaseId: phase.id,
        title: phase.title,
        description: phase.description,
        sequenceNumber: phase.sequence_number,
        ...computed,
      });
    }

    return {
      batchId,
      userId,
      phases: results,
      totalPhases: phases.length,
      completedPhases: results.filter((r) => r.status === "completed").length,
      currentPhase: results.find((r) => r.status === "in_progress") ?? null,
    };
  },

  /**
   * Instructor override: manually unlock a locked phase for a student.
   */
  async manualUnlock(batchId, userId, phaseId, reason, performedBy) {
    if (!reason?.trim()) throw AppError.badRequest("Reason is required");

    const phases = await progressionRepository.listPhasesForBatch(batchId);
    const phase = phases.find((p) => p.id === phaseId);
    if (!phase) throw AppError.notFound("Phase not found");

    const completionMap = await progressionRepository.getCompletionMap(
      batchId,
      userId,
    );
    const existing = completionMap.get(phaseId);
    if (existing && existing.status !== "locked") {
      throw AppError.badRequest(`Phase is already ${existing.status}`);
    }

    await progressionRepository.upsertCompletion({
      batchId,
      userId,
      phaseId,
      status: "in_progress",
      completionPercent: existing?.completion_percent ?? 0,
      unlockReason: "manual_override",
      unlockedBy: performedBy,
      notes: reason,
    });

    await progressionRepository.logEvent({
      batchId,
      userId,
      phaseId,
      eventType: "manual_unlocked",
      reason,
      performedBy,
    });

    return this.getStudentProgress(batchId, userId);
  },

  /**
   * Instructor override: force-complete or force-fail a phase.
   */
  async manualOverride(
    batchId,
    userId,
    phaseId,
    { status, reason, notes },
    performedBy,
  ) {
    if (!["completed", "failed"].includes(status)) {
      throw AppError.badRequest('Status must be "completed" or "failed"');
    }
    if (!reason?.trim()) throw AppError.badRequest("Reason is required");

    const phases = await progressionRepository.listPhasesForBatch(batchId);
    const phase = phases.find((p) => p.id === phaseId);
    if (!phase) throw AppError.notFound("Phase not found");

    await progressionRepository.upsertCompletion({
      batchId,
      userId,
      phaseId,
      status,
      completionPercent: status === "completed" ? 100 : 0,
      completionReason: `manual_${status}`,
      completedBy: performedBy,
      notes: notes ?? reason,
    });

    await progressionRepository.logEvent({
      batchId,
      userId,
      phaseId,
      eventType: status === "completed" ? "manual_completed" : "manual_failed",
      reason,
      performedBy,
      metadata: { notes },
    });

    return this.getStudentProgress(batchId, userId);
  },

  async getEvents(batchId, userId) {
    return progressionRepository.listEvents(batchId, userId);
  },

  async getBatchOverview(batchId) {
    const batch = await batchRepository.findById(batchId);
    if (!batch) throw AppError.notFound("Batch not found");
    return progressionRepository.getBatchProgressOverview(batchId);
  },
};
