import { admissionRepository } from "../repositories/admission.repository.js";
import { programRepository } from "../repositories/program.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { batchRepository } from "../repositories/batch.repository.js";
import { AppError } from "../utils/app-error.js";
import { withTransaction, query } from "../config/db.js";

export const admissionService = {
  // ============ APPLICANT-SIDE ============

  async getPublicProgram(programCode) {
    const {
      rows: [program],
    } = await query(
      `SELECT id, name, code, description, objectives, duration_weeks,
              delivery_mode, status, published_at
         FROM programs
        WHERE code = $1 AND status = 'published'`,
      [programCode],
    );
    if (!program)
      throw AppError.notFound("Program not found or not open for applications");
    return program;
  },

  async submitApplication(userId, programCode, data) {
    const program = await this.getPublicProgram(programCode);

    const existing = await admissionRepository.findActiveByUserAndProgram(
      userId,
      program.id,
    );
    if (existing) {
      throw AppError.conflict(
        existing.status === "draft"
          ? "You already have a draft application for this program"
          : "You already have a pending application for this program",
      );
    }

    const application = await admissionRepository.create({
      applicant_user_id: userId,
      program_id: program.id,
      motivation: data.motivation,
      experience: data.experience,
      education_details: data.education_details,
      contact_phone: data.contact_phone,
      submit: true,
    });

    // Fire notification
    try {
      const { notificationService } = await import("./notification.service.js");
      const user = await userRepository.findById(userId);
      await notificationService.notify({
        userId,
        type: "application_submitted",
        data: {
          applicantName: user?.first_name ?? "there",
          programName: program.name,
          applicationNumber: application.application_number,
        },
      });
    } catch (err) {
      console.error("[notify] application_submitted failed:", err.message);
    }

    return application;
  },

  async getMyApplications(userId) {
    return admissionRepository.listMyApplications(userId);
  },

  // ============ ADMIN-SIDE ============

  async list(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    const { rows, total } = await admissionRepository.list({
      search: query.search?.trim() || null,
      programId: query.programId || null,
      status: query.status || null,
      limit,
      offset,
    });

    return {
      data: rows,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  },

  async getById(id) {
    const reg = await admissionRepository.findById(id);
    if (!reg) throw AppError.notFound("Application not found");
    const reviews = await admissionRepository.listReviews(id);
    return { ...reg, reviews };
  },

  async review(id, { decision, comments }, reviewerId) {
    const reg = await admissionRepository.findById(id);
    if (!reg) throw AppError.notFound("Application not found");

    // decision -> status mapping
    const statusMap = {
      approved: "approved",
      rejected: "rejected",
      request_information: "information_requested",
      under_review: "under_review",
    };
    const newStatus = statusMap[decision];
    if (!newStatus) throw AppError.badRequest(`Unknown decision: ${decision}`);

    if (["enrolled", "withdrawn"].includes(reg.status)) {
      throw AppError.badRequest(
        `Cannot review an application that is already ${reg.status}`,
      );
    }

    await admissionRepository.updateStatus(id, {
      status: newStatus,
      reviewed_by: reviewerId,
      review_notes: comments,
    });

    await admissionRepository.addReview({
      registration_id: id,
      reviewer_user_id: reviewerId,
      decision,
      comments,
    });

    return this.getById(id);
  },

  // ============ APPROVE + ENROLL ============

  async approveAndEnroll(id, batchId, reviewerId, comments) {
    const reg = await admissionRepository.findById(id);
    if (!reg) throw AppError.notFound("Application not found");
    if (reg.status === "enrolled")
      throw AppError.badRequest("Application is already enrolled");
    if (reg.status === "withdrawn")
      throw AppError.badRequest("Cannot enroll a withdrawn application");

    const batch = await batchRepository.findById(batchId);
    if (!batch) throw AppError.notFound("Batch not found");
    if (batch.program_id !== reg.program_id) {
      throw AppError.badRequest("Batch does not belong to this program");
    }
    if (["cancelled", "archived", "completed"].includes(batch.status)) {
      throw AppError.badRequest(`Cannot enroll into a ${batch.status} batch`);
    }
    if (batch.enrollment_limit) {
      const count = await batchRepository.countActiveEnrollments(batchId);
      if (count >= batch.enrollment_limit) {
        throw AppError.badRequest("Batch has reached enrollment limit");
      }
    }

    const user = await userRepository.findById(reg.applicant_user_id);
    if (!user) throw AppError.notFound("Applicant user not found");
    if (user.account_status !== "active") {
      throw AppError.badRequest("Applicant account is not active");
    }

    // Check for existing active enrollment in this batch
    const existing = await batchRepository.findActiveEnrollment(
      batchId,
      reg.applicant_user_id,
    );
    if (existing) {
      throw AppError.conflict("Applicant is already enrolled in this batch");
    }

    // TRANSACTION: student profile + role + enrollment + registration status
    await withTransaction(async (client) => {
      // 1. Ensure student_profiles row
      const {
        rows: [existingProfile],
      } = await client.query(
        "SELECT id FROM student_profiles WHERE user_id = $1",
        [reg.applicant_user_id],
      );

      if (!existingProfile) {
        const studentNumber = "STU-" + Date.now().toString(36).toUpperCase();
        await client.query(
          `INSERT INTO student_profiles (user_id, student_number, admission_date, status)
           VALUES ($1, $2, CURRENT_DATE, 'active')`,
          [reg.applicant_user_id, studentNumber],
        );
      }

      // 2. Ensure student role
      await client.query(
        `INSERT INTO user_roles (user_id, role_id, assigned_by)
         SELECT $1, id, $2 FROM roles WHERE role_code = 'student'
         ON CONFLICT DO NOTHING`,
        [reg.applicant_user_id, reviewerId],
      );

      // 3. Create batch enrollment
      await client.query(
        `INSERT INTO batch_enrollments (batch_id, user_id, added_by)
         VALUES ($1, $2, $3)`,
        [batchId, reg.applicant_user_id, reviewerId],
      );

      // 4. Update registration
      await client.query(
        `UPDATE program_registrations
            SET status = 'enrolled',
                enrolled_batch_id = $2,
                reviewed_by = $3,
                reviewed_at = NOW(),
                review_notes = COALESCE($4, review_notes),
                updated_at = NOW()
          WHERE id = $1`,
        [id, batchId, reviewerId, comments ?? null],
      );

      // 5. Log review
      await client.query(
        `INSERT INTO registration_reviews
           (registration_id, reviewer_user_id, decision, comments)
         VALUES ($1, $2, 'approved', $3)`,
        [
          id,
          reviewerId,
          comments ?? `Approved and enrolled into batch ${batch.batch_code}`,
        ],
      );
    });
    // After the main transaction — issue an invoice for the enrollment
    try {
      const { financeService } = await import("./finance.service.js");
      const { studentEnrollments } =
        await import("../repositories/admission.repository.js"); // if exists
      // Find the student_enrollment_id for this user+program
      const { query } = await import("../config/db.js");
      const {
        rows: [enrollment],
      } = await query(
        `SELECT id FROM student_enrollments
      WHERE student_id IN (SELECT id FROM student_profiles WHERE user_id = $1)
        AND program_id = $2
      ORDER BY created_at DESC LIMIT 1`,
        [reg.applicant_user_id, reg.program_id],
      );

      if (enrollment) {
        await financeService.createInvoiceForEnrollment(
          reg.applicant_user_id,
          reg.program_id,
          batchId,
          enrollment.id,
          reviewerId,
        );
      }
    } catch (err) {
      console.error("[finance] auto-invoice failed:", err.message);
      // Don't fail the enrollment if invoicing fails
    }
    // Fire notifications (after transaction commits)
    (async () => {
      try {
        const { notificationService } =
          await import("./notification.service.js");
        const program = await programRepository.findById(reg.program_id);
        const batch = await batchRepository.findById(batchId);

        await notificationService.notify({
          userId: reg.applicant_user_id,
          type: "application_approved",
          data: { programName: program?.name ?? "the program" },
        });
        await notificationService.notify({
          userId: reg.applicant_user_id,
          type: "enrollment_confirmed",
          data: {
            programName: program?.name ?? "the program",
            batchName: batch?.name ?? "your batch",
          },
        });
      } catch (err) {
        console.error("[notify] enrollment notifications failed:", err.message);
      }
    })();

    return this.getById(id);
  },
};
