import { batchRepository } from "../repositories/batch.repository.js";
import { programRepository } from "../repositories/program.repository.js";
import { versionRepository } from "../repositories/curriculum.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";

export const batchService = {
  async list(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    const { rows, total } = await batchRepository.list({
      search: query.search?.trim() || null,
      programId: query.programId || null,
      status: query.status || null,
      year: query.year ? Number(query.year) : null,
      limit,
      offset,
    });

    return {
      data: rows,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  },

  async getById(id) {
    const batch = await batchRepository.findById(id);
    if (!batch) throw AppError.notFound("Batch not found");
    return batch;
  },

  async create(data, userId) {
    const program = await programRepository.findById(data.program_id);
    if (!program) throw AppError.notFound("Program not found");

    const version = await versionRepository.findById(
      data.curriculum_version_id,
    );
    if (!version) throw AppError.notFound("Curriculum version not found");
    if (version.program_id !== data.program_id) {
      throw AppError.badRequest(
        "Curriculum version does not belong to this program",
      );
    }
    if (version.status !== "published") {
      throw AppError.badRequest(
        "Batches can only attach to published curriculum versions",
      );
    }

    const existing = await batchRepository.findByCode(data.batch_code);
    if (existing) throw AppError.conflict("Batch code already exists");

    const created = await batchRepository.create({
      ...data,
      created_by: userId,
    });
    return this.getById(created.id);
  },

  async update(id, data) {
    const existing = await batchRepository.findById(id);
    if (!existing) throw AppError.notFound("Batch not found");

    if (data.batch_code && data.batch_code !== existing.batch_code) {
      const taken = await batchRepository.findByCode(data.batch_code);
      if (taken) throw AppError.conflict("Batch code already exists");
    }

    await batchRepository.update(id, data);
    return this.getById(id);
  },

  async delete(id) {
    const existing = await batchRepository.findById(id);
    if (!existing) throw AppError.notFound("Batch not found");
    if (existing.student_count > 0) {
      throw AppError.badRequest(
        "Cannot delete a batch with active students. Archive it instead.",
      );
    }
    await batchRepository.deleteById(id);
  },

  // ----- enrollments -----
  async listEnrollments(batchId) {
    await this.getById(batchId);
    return batchRepository.listEnrollments(batchId);
  },

  async enrollStudent(batchId, userId, addedBy) {
    const batch = await this.getById(batchId);
    if (
      batch.status === "cancelled" ||
      batch.status === "archived" ||
      batch.status === "completed"
    ) {
      throw AppError.badRequest(`Cannot enroll into a ${batch.status} batch`);
    }

    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");
    if (user.account_status !== "active") {
      throw AppError.badRequest("Cannot enroll an inactive user");
    }

    const existing = await batchRepository.findActiveEnrollment(
      batchId,
      userId,
    );
    if (existing)
      throw AppError.conflict("User is already enrolled in this batch");

    if (batch.enrollment_limit) {
      const count = await batchRepository.countActiveEnrollments(batchId);
      if (count >= batch.enrollment_limit) {
        throw AppError.badRequest("Batch has reached enrollment limit");
      }
    }

    await batchRepository.createEnrollment(batchId, userId, addedBy);
    return this.listEnrollments(batchId);
  },

  async removeEnrollment(batchId, enrollmentId, status = "removed") {
    const enrollment = await batchRepository.findEnrollmentById(enrollmentId);
    if (!enrollment || enrollment.batch_id !== batchId) {
      throw AppError.notFound("Enrollment not found in this batch");
    }
    if (enrollment.status !== "active") {
      throw AppError.badRequest("Enrollment is not active");
    }
    await batchRepository.setEnrollmentStatus(enrollmentId, status);
    return this.listEnrollments(batchId);
  },

  // ----- transfers -----
  async transferStudent(
    sourceEnrollmentId,
    destinationBatchId,
    userId,
    reason,
    requestedBy,
  ) {
    const enrollment =
      await batchRepository.findEnrollmentById(sourceEnrollmentId);
    if (!enrollment) throw AppError.notFound("Source enrollment not found");
    if (enrollment.status !== "active")
      throw AppError.badRequest("Source enrollment is not active");

    const dest = await this.getById(destinationBatchId);
    if (dest.status === "cancelled" || dest.status === "archived") {
      throw AppError.badRequest(
        "Cannot transfer to an archived or cancelled batch",
      );
    }
    if (dest.id === enrollment.batch_id) {
      throw AppError.badRequest("Source and destination batch are the same");
    }

    const existing = await batchRepository.findActiveEnrollment(
      destinationBatchId,
      enrollment.user_id,
    );
    if (existing)
      throw AppError.conflict(
        "User is already enrolled in the destination batch",
      );

    // Remove from source, add to destination (atomic-ish — two queries)
    await batchRepository.setEnrollmentStatus(
      sourceEnrollmentId,
      "transferred",
    );
    await batchRepository.createEnrollment(
      destinationBatchId,
      enrollment.user_id,
      requestedBy,
    );

    return {
      from: enrollment.batch_id,
      to: destinationBatchId,
      user_id: enrollment.user_id,
    };
  },

  // ----- staff -----
  async listStaff(batchId) {
    await this.getById(batchId);
    return batchRepository.listStaff(batchId);
  },

  async assignStaff(batchId, userId, assignmentType, assignedBy) {
    await this.getById(batchId);
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    const roles = await userRepository.findRolesByUserId(userId);
    const allowed =
      assignmentType === "instructor"
        ? ["instructor", "super_admin"]
        : assignmentType === "mentor"
          ? ["mentor", "instructor", "super_admin"]
          : assignmentType === "assistant"
            ? ["instructor", "mentor", "super_admin"]
            : ["super_admin"];

    if (!allowed.some((r) => roles.includes(r))) {
      throw AppError.badRequest(
        `User does not have a role compatible with "${assignmentType}"`,
      );
    }

    try {
      await batchRepository.assignStaff(
        batchId,
        userId,
        assignmentType,
        assignedBy,
      );
    } catch (err) {
      if (err.code === "23505")
        throw AppError.conflict("User is already assigned to this role");
      throw err;
    }
    return this.listStaff(batchId);
  },

  async endStaffAssignment(batchId, assignmentId) {
    const result = await batchRepository.endStaffAssignment(
      batchId,
      assignmentId,
    );
    if (!result) throw AppError.notFound("Active staff assignment not found");
    return this.listStaff(batchId);
  },

  // ----- groups -----
  async listGroups(batchId) {
    await this.getById(batchId);
    return batchRepository.listGroups(batchId);
  },

  async createGroup(batchId, data) {
    await this.getById(batchId);
    try {
      return await batchRepository.createGroup(batchId, data);
    } catch (err) {
      if (err.code === "23505")
        throw AppError.conflict("Group code already used in this batch");
      throw err;
    }
  },

  async listGroupMembers(groupId) {
    return batchRepository.listGroupMembers(groupId);
  },

  async addGroupMember(groupId, userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");
    try {
      return await batchRepository.addGroupMember(groupId, userId, false);
    } catch (err) {
      if (err.code === "23505")
        throw AppError.conflict("User is already in this group");
      throw err;
    }
  },

  async removeGroupMember(groupId, membershipId) {
    const result = await batchRepository.removeGroupMember(
      groupId,
      membershipId,
    );
    if (!result) throw AppError.notFound("Active group membership not found");
    return result;
  },
};
