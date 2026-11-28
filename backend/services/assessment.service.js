import { assessmentRepository } from "../repositories/assessment.repository.js";
import { phaseRepository } from "../repositories/curriculum.repository.js";
import { learningRepository } from "../repositories/learning.repository.js";
import { AppError } from "../utils/app-error.js";

// ---------- auto-grading helpers ----------
function gradeObjectiveQuestion(question, answer) {
  if (!answer) return { awarded: 0 };

  const correctIds = (question.options ?? [])
    .filter((o) => o.is_correct)
    .map((o) => o.id)
    .sort();

  const chosenIds = (answer.selected_option_ids ?? []).slice().sort();

  if (
    question.question_type === "single_choice" ||
    question.question_type === "true_false"
  ) {
    return {
      awarded:
        chosenIds.length === 1 && chosenIds[0] === correctIds[0]
          ? question.marks
          : 0,
    };
  }

  if (question.question_type === "multiple_choice") {
    const exact =
      correctIds.length === chosenIds.length &&
      correctIds.every((id, i) => id === chosenIds[i]);
    return { awarded: exact ? question.marks : 0 };
  }

  return null; // manual grading
}

export const assessmentService = {
  // ============ AUTHORING ============
  async createForPhase(phaseId, data, userId) {
    const phase = await phaseRepository.findById(phaseId);
    if (!phase) throw AppError.notFound("Phase not found");

    if (Number(data.pass_mark) > Number(data.total_marks)) {
      throw AppError.badRequest("pass_mark cannot exceed total_marks");
    }

    return assessmentRepository.create({
      curriculum_phase_id: phaseId,
      ...data,
      created_by: userId,
    });
  },

  async listForPhase(phaseId) {
    const phase = await phaseRepository.findById(phaseId);
    if (!phase) throw AppError.notFound("Phase not found");
    return assessmentRepository.listByPhase(phaseId);
  },

  async getById(id) {
    const a = await assessmentRepository.findById(id);
    if (!a) throw AppError.notFound("Assessment not found");
    return a;
  },

  async update(id, data) {
    const a = await assessmentRepository.findById(id);
    if (!a) throw AppError.notFound("Assessment not found");
    if (a.status === "published") {
      throw AppError.badRequest(
        "Cannot edit a published assessment. Close it first.",
      );
    }
    if (
      data.pass_mark !== undefined &&
      data.total_marks !== undefined &&
      Number(data.pass_mark) > Number(data.total_marks)
    ) {
      throw AppError.badRequest("pass_mark cannot exceed total_marks");
    }
    return assessmentRepository.update(id, data);
  },

  async publish(id) {
    const a = await assessmentRepository.findById(id);
    if (!a) throw AppError.notFound("Assessment not found");
    if (a.questions.length === 0) {
      throw AppError.badRequest(
        "Cannot publish an assessment with no questions",
      );
    }
    await assessmentRepository.publish(id);
    return this.getById(id);
  },

  async close(id) {
    const a = await assessmentRepository.findById(id);
    if (!a) throw AppError.notFound("Assessment not found");
    await assessmentRepository.close(id);
    return this.getById(id);
  },

  async delete(id) {
    const a = await assessmentRepository.findById(id);
    if (!a) throw AppError.notFound("Assessment not found");
    if (a.status === "published") {
      throw AppError.badRequest(
        "Cannot delete a published assessment. Close it first.",
      );
    }
    await assessmentRepository.deleteById(id);
  },

  // ============ QUESTIONS ============
  async addQuestion(assessmentId, data) {
    const a = await assessmentRepository.findById(assessmentId);
    if (!a) throw AppError.notFound("Assessment not found");
    if (a.status === "published") {
      throw AppError.badRequest(
        "Cannot add questions to a published assessment",
      );
    }
    const OPTION_BASED_TYPES = [
      "single_choice",
      "multiple_choice",
      "true_false",
    ];
    if (
      !OPTION_BASED_TYPES.includes(data.question_type) &&
      data.options?.length
    ) {
      throw AppError.badRequest(
        "Only single_choice, multiple_choice, and true_false support options",
      );
    }
    if (["single_choice", "true_false"].includes(data.question_type)) {
      const correct = data.options?.filter((o) => o.is_correct).length ?? 0;
      if (correct !== 1) {
        throw AppError.badRequest(
          "Single choice / true_false requires exactly one correct option",
        );
      }
    }

    // Auto-assign sequence_number
    const sequence_number =
      (a.questions.length > 0
        ? Math.max(...a.questions.map((q) => q.sequence_number))
        : 0) + 1;

    return assessmentRepository.addQuestion(assessmentId, {
      ...data,
      sequence_number,
    });
  },

  async updateQuestion(questionId, data) {
    const q = await assessmentRepository.findQuestionById(questionId);
    if (!q) throw AppError.notFound("Question not found");
    const a = await assessmentRepository.findById(q.assessment_id);
    if (a.status === "published") {
      throw AppError.badRequest(
        "Cannot edit questions of a published assessment",
      );
    }
    if (data.options) {
      await assessmentRepository.replaceQuestionOptions(
        questionId,
        data.options,
      );
    }
    if (
      data.question_text !== undefined ||
      data.marks !== undefined ||
      data.explanation !== undefined
    ) {
      await assessmentRepository.updateQuestion(questionId, {
        question_text: data.question_text,
        marks: data.marks,
        explanation: data.explanation,
      });
    }
    return assessmentRepository.findQuestionById(questionId);
  },

  async deleteQuestion(questionId) {
    const q = await assessmentRepository.findQuestionById(questionId);
    if (!q) throw AppError.notFound("Question not found");
    const a = await assessmentRepository.findById(q.assessment_id);
    if (a.status === "published") {
      throw AppError.badRequest(
        "Cannot delete questions of a published assessment",
      );
    }
    await assessmentRepository.deleteQuestion(questionId);
  },

  // ============ ASSIGN TO BATCH ============
  async assignToBatch(assessmentId, data, userId) {
    const a = await assessmentRepository.findById(assessmentId);
    if (!a) throw AppError.notFound("Assessment not found");
    if (a.status !== "published") {
      throw AppError.badRequest(
        "Only published assessments can be assigned to batches",
      );
    }

    const result = await assessmentRepository.assignToBatch(assessmentId, {
      ...data,
      assigned_by: userId,
    });

    // Fire notification to batch students (fire-and-forget)
    (async () => {
      try {
        const { learningRepository } =
          await import("../repositories/learning.repository.js");
        const { notificationService } =
          await import("./notification.service.js");
        const studentIds = await learningRepository.listBatchStudentIds(
          data.batch_id,
        );
        const dueDate = data.due_at
          ? new Date(data.due_at).toLocaleDateString()
          : null;
        await notificationService.notifyMany({
          userIds: studentIds,
          type: "assessment_assigned",
          data: { assessmentName: a.title, dueDate },
        });
      } catch (err) {
        console.error("[notify] assessment_assigned failed:", err.message);
      }
    })();

    return result;
  },

  async listAssignments(assessmentId) {
    const a = await assessmentRepository.findById(assessmentId);
    if (!a) throw AppError.notFound("Assessment not found");
    return assessmentRepository.listAssignments(assessmentId);
  },

  // ============ STUDENT: TAKE ASSESSMENT ============
  async listMyAssessments(userId, batchId) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment) throw AppError.forbidden("Not enrolled in this batch");

    const { rows } = await (
      await import("../config/db.js")
    ).query(
      `SELECT
         a.*,
         aa.available_from, aa.due_at,
         (SELECT COUNT(*)::int FROM assessment_attempts at
            WHERE at.assessment_id = a.id AND at.user_id = $1) AS attempts_used
       FROM assessments a
       JOIN assessment_assignments aa ON aa.assessment_id = a.id
       WHERE aa.batch_id = $2 AND a.status = 'published'
       ORDER BY aa.due_at NULLS LAST, a.created_at`,
      [userId, batchId],
    );
    return rows;
  },

  async startAttempt(userId, batchId, assessmentId) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment) throw AppError.forbidden("Not enrolled in this batch");

    const a = await assessmentRepository.findById(assessmentId);
    if (!a) throw AppError.notFound("Assessment not found");
    if (a.status !== "published")
      throw AppError.badRequest("Assessment is not open");

    const assignment = await assessmentRepository.findAssignmentForBatch(
      assessmentId,
      batchId,
    );
    if (!assignment)
      throw AppError.badRequest("Assessment is not assigned to this batch");

    const now = new Date();
    if (
      assignment.available_from &&
      new Date(assignment.available_from) > now
    ) {
      throw AppError.badRequest("Assessment is not yet available");
    }
    if (assignment.due_at && new Date(assignment.due_at) < now) {
      throw AppError.badRequest("Assessment is past its due date");
    }

    const attempts = await assessmentRepository.countAttempts(
      assessmentId,
      userId,
    );
    if (a.max_attempts && attempts >= a.max_attempts) {
      throw AppError.badRequest(`You've used all ${a.max_attempts} attempts`);
    }

    // Check for in-progress attempt — resume if exists
    const existing = await assessmentRepository.listAttemptsForUser(
      assessmentId,
      userId,
    );
    const inProgress = existing.find((at) => at.status === "in_progress");
    if (inProgress) return inProgress;

    return assessmentRepository.createAttempt(assessmentId, batchId, userId);
  },

  async submitAttempt(userId, attemptId, answers) {
    const attempt = await assessmentRepository.findAttemptByUserAndId(
      attemptId,
      userId,
    );
    if (!attempt) throw AppError.notFound("Attempt not found");
    if (attempt.status !== "in_progress")
      throw AppError.badRequest("Attempt is already submitted");

    const assessment = await assessmentRepository.findById(
      attempt.assessment_id,
    );

    // Upsert answers
    for (const ans of answers) {
      await assessmentRepository.upsertAnswer(attempt.id, ans.question_id, {
        selected_option_ids: ans.selected_option_ids,
        answer_text: ans.answer_text,
      });
    }

    // Auto-grade objective questions
    let totalAwarded = 0;
    let allGraded = true;
    let highestPossible = 0;

    for (const q of assessment.questions) {
      highestPossible += Number(q.marks);
      const answer = answers.find((a) => a.question_id === q.id);
      const autoScore = gradeObjectiveQuestion(q, answer);
      if (autoScore !== null) {
        await assessmentRepository.upsertAnswer(attempt.id, q.id, {
          selected_option_ids: answer?.selected_option_ids,
          answer_text: answer?.answer_text,
        });
        // Mark awarded
        const stored = (
          await assessmentRepository.listAnswers(attempt.id)
        ).find((a) => a.question_id === q.id);
        if (stored) {
          await assessmentRepository.gradeAnswer(stored.id, {
            awarded_marks: autoScore.awarded,
            feedback: "Auto-graded",
            graded_by: null,
          });
        }
        totalAwarded += autoScore.awarded;
      } else {
        allGraded = false;
      }
    }

    const passed = null; // unknown until manual grading if any
    const finalScore = allGraded ? totalAwarded : null;

    const updated = await assessmentRepository.markAttemptGraded(attempt.id, {
      score: finalScore,
      passed: allGraded ? finalScore >= Number(assessment.pass_mark) : null,
      status: allGraded ? "graded" : "submitted",
    });

    return { attempt: updated, autoGraded: allGraded, score: finalScore };
  },

  async getMyAttempt(userId, attemptId) {
    const attempt = await assessmentRepository.findAttemptByUserAndId(
      attemptId,
      userId,
    );
    if (!attempt) throw AppError.notFound("Attempt not found");
    const answers = await assessmentRepository.listAnswers(attemptId);
    return { attempt, answers };
  },

  // ============ INSTRUCTOR: GRADE ============
  async listAttempts(assessmentId) {
    const a = await assessmentRepository.findById(assessmentId);
    if (!a) throw AppError.notFound("Assessment not found");
    return assessmentRepository.listAttemptsForAssessment(assessmentId);
  },
  async listAll(query) {
    return assessmentRepository.listAll({ status: query.status || null });
  },
  async getAttemptForGrading(attemptId) {
    const attempt = await assessmentRepository.findAttemptById(attemptId);
    if (!attempt) throw AppError.notFound("Attempt not found");
    const answers = await assessmentRepository.listAnswers(attemptId);
    const assessment = await assessmentRepository.findById(
      attempt.assessment_id,
    );
    return { attempt, answers, assessment };
  },

  async gradeAnswer(answerId, { awarded_marks, feedback }, graderId) {
    return assessmentRepository.gradeAnswer(answerId, {
      awarded_marks,
      feedback,
      graded_by: graderId,
    });
  },

  async finalizeGrading(attemptId) {
    const attempt = await assessmentRepository.findAttemptById(attemptId);
    if (!attempt) throw AppError.notFound("Attempt not found");
    const assessment = await assessmentRepository.findById(
      attempt.assessment_id,
    );

    const answers = await assessmentRepository.listAnswers(attemptId);
    const totalAwarded = answers.reduce(
      (sum, a) => sum + Number(a.awarded_marks ?? 0),
      0,
    );

    const passed = totalAwarded >= Number(assessment.pass_mark);
    const graded = await assessmentRepository.markAttemptGraded(attemptId, {
      score: totalAwarded,
      passed,
      status: "graded",
    });

    // Fire notification to student
    (async () => {
      try {
        const { notificationService } =
          await import("./notification.service.js");
        await notificationService.notify({
          userId: attempt.user_id,
          type: "assessment_graded",
          data: {
            assessmentName: assessment?.title ?? "the assessment",
            score: totalAwarded,
            passed: !!passed,
          },
        });
      } catch (err) {
        console.error("[notify] assessment_graded failed:", err.message);
      }
    })();

    return graded;
  },
};
