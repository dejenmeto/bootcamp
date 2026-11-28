import { projectRepository } from "../repositories/project.repository.js";
import { programRepository } from "../repositories/program.repository.js";
import { phaseRepository } from "../repositories/curriculum.repository.js";
import { learningRepository } from "../repositories/learning.repository.js";
import { AppError } from "../utils/app-error.js";

export const projectService = {
  // ============ AUTHORING ============
  async create(programId, data, userId) {
    const program = await programRepository.findById(programId);
    if (!program) throw AppError.notFound("Program not found");

    if (data.phase_id) {
      const phase = await phaseRepository.findById(data.phase_id);
      if (!phase) throw AppError.notFound("Phase not found");
    }

    return projectRepository.create({
      program_id: programId,
      ...data,
      created_by: userId,
    });
  },

  async listForProgram(programId) {
    const program = await programRepository.findById(programId);
    if (!program) throw AppError.notFound("Program not found");
    return projectRepository.listByProgram(programId);
  },

  async getById(id) {
    const p = await projectRepository.findById(id);
    if (!p) throw AppError.notFound("Project not found");
    return p;
  },

  async update(id, data) {
    const p = await projectRepository.findById(id);
    if (!p) throw AppError.notFound("Project not found");
    if (p.status === "published") {
      throw AppError.badRequest(
        "Cannot edit a published project. Close it first.",
      );
    }
    return projectRepository.update(id, data);
  },

  async publish(id) {
    const p = await projectRepository.findById(id);
    if (!p) throw AppError.notFound("Project not found");
    const updated = await projectRepository.publish(id);
    return this.getById(updated.id);
  },

  async close(id) {
    const p = await projectRepository.findById(id);
    if (!p) throw AppError.notFound("Project not found");
    await projectRepository.close(id);
    return this.getById(id);
  },

  async delete(id) {
    const p = await projectRepository.findById(id);
    if (!p) throw AppError.notFound("Project not found");
    if (p.status === "published") {
      throw AppError.badRequest(
        "Cannot delete a published project. Close it first.",
      );
    }
    await projectRepository.deleteById(id);
  },

  async addMilestone(projectId, data) {
    const p = await projectRepository.findById(projectId);
    if (!p) throw AppError.notFound("Project not found");
    return projectRepository.addMilestone(projectId, data);
  },

  async deleteMilestone(milestoneId) {
    await projectRepository.deleteMilestone(milestoneId);
  },

  async assignToBatch(projectId, data, userId) {
    const p = await projectRepository.findById(projectId);
    if (!p) throw AppError.notFound("Project not found");
    if (p.status !== "published") {
      throw AppError.badRequest("Only published projects can be assigned");
    }
    return projectRepository.assignToBatch(projectId, {
      ...data,
      assigned_by: userId,
    });
  },

  // ============ STUDENT SIDE ============
  async listMyProjects(userId, batchId) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment) throw AppError.forbidden("Not enrolled in this batch");
    return projectRepository.listMyProjects(batchId, userId);
  },

  async listMySubmissions(userId, batchId, projectId) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment) throw AppError.forbidden("Not enrolled in this batch");
    return projectRepository.listMySubmissions(projectId, userId);
  },

  async submitProject(userId, batchId, projectId, data) {
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment) throw AppError.forbidden("Not enrolled in this batch");

    const p = await projectRepository.findById(projectId);
    if (!p) throw AppError.notFound("Project not found");
    if (!["published", "closed"].includes(p.status)) {
      throw AppError.badRequest("Project is not accepting submissions");
    }

    const assignment = await projectRepository.findAssignment(
      projectId,
      batchId,
    );
    if (!assignment)
      throw AppError.badRequest("Project is not assigned to this batch");

    // Reject if latest submission is under review or accepted
    const existing = await projectRepository.listMySubmissions(
      projectId,
      userId,
    );
    const latest = existing[0];
    if (
      latest &&
      ["submitted", "under_review", "accepted"].includes(latest.status)
    ) {
      throw AppError.badRequest(
        latest.status === "accepted"
          ? "Your submission was accepted — no need to resubmit"
          : "Your previous submission is still under review",
      );
    }

    const submission = await projectRepository.createSubmission({
      project_id: projectId,
      batch_id: batchId,
      user_id: userId,
      repository_url: data.repository_url,
      deployment_url: data.deployment_url,
      description: data.description,
      technologies: data.technologies,
    });

    // Resolve any open revision requests from the previous submission
    if (latest) {
      await projectRepository.resolveRevisionRequests(latest.id);
    }

    // Attach files if any
    if (data.file_ids?.length) {
      for (const fileId of data.file_ids) {
        await projectRepository.addSubmissionFile(submission.id, fileId, null);
      }
    }

    return projectRepository.findSubmissionById(submission.id);
  },

  // ============ REVIEWS ============
  async listSubmissions(projectId) {
    const p = await projectRepository.findById(projectId);
    if (!p) throw AppError.notFound("Project not found");
    return projectRepository.listSubmissions(projectId);
  },

  async getSubmission(id) {
    const s = await projectRepository.findSubmissionById(id);
    if (!s) throw AppError.notFound("Submission not found");
    const revisions = await projectRepository.listRevisionRequests(id);
    return { ...s, revision_requests: revisions };
  },

  async reviewSubmission(submissionId, data, reviewerId) {
    const s = await projectRepository.findSubmissionById(submissionId);
    if (!s) throw AppError.notFound("Submission not found");

    if (
      !["submitted", "under_review", "revision_requested"].includes(s.status)
    ) {
      throw AppError.badRequest(
        `Cannot review a submission with status "${s.status}"`,
      );
    }

    const review = await projectRepository.addReview({
      submission_id: submissionId,
      reviewer_user_id: reviewerId,
      score: data.score ?? null,
      decision: data.decision,
      strengths: data.strengths ?? null,
      improvement_areas: data.improvement_areas ?? null,
      feedback: data.feedback ?? null,
    });

    // Update submission status based on decision
    const statusMap = {
      accepted: "accepted",
      rejected: "rejected",
      revision_requested: "revision_requested",
      pending: "under_review",
    };
    await projectRepository.setSubmissionStatus(
      submissionId,
      statusMap[data.decision],
    );

    // If revision requested, create a revision request record
    if (data.decision === "revision_requested") {
      if (!data.revision_instructions?.trim()) {
        throw AppError.badRequest(
          "revision_instructions is required when requesting revision",
        );
      }
      await projectRepository.addRevisionRequest({
        submission_id: submissionId,
        review_id: review.id,
        requested_by: reviewerId,
        instructions: data.revision_instructions,
        due_at: data.revision_due_at ?? null,
      });
    }
    // Fire-and-forget: recompute progression (in case projects gate phases in future)
    import("./progression.service.js")
      .then(({ progressionService }) => {
        progressionService
          .recomputeAllPhases(s.batch_id, s.user_id)
          .catch((err) => {
            console.error(
              "[progression] auto-recompute failed after project review:",
              err.message,
            );
          });
      })
      .catch(() => {});

    return this.getSubmission(submissionId);
  },
};
