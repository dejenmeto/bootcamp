import { certificateRepository } from "../repositories/certificate.repository.js";
import { programRepository } from "../repositories/program.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { batchRepository } from "../repositories/batch.repository.js";
import { fileService } from "./file.service.js";
import { generateCertificatePdf } from "./certificate-pdf.service.js";
import { AppError } from "../utils/app-error.js";
import { env } from "../config/env.js";

// Public verify base URL — from env or default
const VERIFY_BASE_URL =
  env.CERTIFICATE_VERIFY_BASE_URL ?? "http://localhost:5173/verify";

function formatName(user) {
  const first = user.first_name ?? "";
  const middle = user.middle_name ? ` ${user.middle_name}` : "";
  const last = user.last_name ?? "";
  return `${first}${middle} ${last}`.trim() || user.email;
}

export const certificateService = {
  // ============ TEMPLATES ============
  async createTemplate(data) {
    return certificateRepository.createTemplate(data);
  },

  async listTemplates() {
    return certificateRepository.listTemplates();
  },

  async updateTemplate(id, data) {
    const t = await certificateRepository.findTemplateById(id);
    if (!t) throw AppError.notFound("Template not found");
    return certificateRepository.updateTemplate(id, data);
  },

  async deleteTemplate(id) {
    const t = await certificateRepository.findTemplateById(id);
    if (!t) throw AppError.notFound("Template not found");
    await certificateRepository.deleteTemplate(id);
  },

  // ============ ISSUE ============
  async issueCertificate(
    { user_id, program_id, batch_id = null, template_id = null },
    issuerId,
  ) {
    // Validate user + program
    const user = await userRepository.findById(user_id);
    if (!user) throw AppError.notFound("User not found");

    const program = await programRepository.findById(program_id);
    if (!program) throw AppError.notFound("Program not found");

    if (batch_id) {
      const batch = await batchRepository.findById(batch_id);
      if (!batch) throw AppError.notFound("Batch not found");
      if (batch.program_id !== program_id) {
        throw AppError.badRequest("Batch does not belong to this program");
      }
    }

    // Check for existing active certificate
    const existing = await certificateRepository.hasIssued(user_id, program_id);
    if (existing) {
      throw AppError.conflict(
        "This user already has an active certificate for this program",
      );
    }

    // Generate numbers
    const certificate_number =
      await certificateRepository.generateCertificateNumber();
    const verification_code =
      await certificateRepository.generateVerificationCode();

    // Generate PDF
    const pdfBuffer = await generateCertificatePdf({
      studentName: formatName(user),
      programName: program.name,
      issuedDate: new Date(),
      certificateNumber: certificate_number,
      verificationCode: verification_code,
      organizationName: "EBMS Bootcamp",
      verificationBaseUrl: VERIFY_BASE_URL,
    });

    // Upload PDF to storage
    const storedFile = await fileService.upload({
      buffer: pdfBuffer,
      originalName: `${certificate_number}.pdf`,
      mimeType: "application/pdf",
      uploadedBy: issuerId,
      visibility: "private",
    });

    // Create certificate record
    const certificate = await certificateRepository.createCertificate({
      user_id,
      program_id,
      batch_id,
      template_id,
      certificate_number,
      verification_code,
      issued_by: issuerId,
      file_id: storedFile.id,
    });

    const cert = await this.getById(certificate.id);

    // Fire notification
    (async () => {
      try {
        const { notificationService } =
          await import("./notification.service.js");
        await notificationService.notify({
          userId: user_id,
          type: "certificate_issued",
          data: {
            certificateNumber: cert.certificate_number,
            programName: program.name,
          },
        });
      } catch (err) {
        console.error("[notify] certificate_issued failed:", err.message);
      }
    })();

    return cert;
  },

  // ============ READ ============
  async getById(id) {
    const c = await certificateRepository.findById(id);
    if (!c) throw AppError.notFound("Certificate not found");
    return c;
  },

  async listMy(userId) {
    return certificateRepository.listByUser(userId);
  },

  async listAll(query) {
    return certificateRepository.listAll({
      search: query.search?.trim() || null,
      status: query.status || null,
      limit: query.limit ? Number(query.limit) : 100,
      offset: query.offset ? Number(query.offset) : 0,
    });
  },

  async verifyByCode(code) {
    const c = await certificateRepository.findByVerificationCode(code);
    if (!c) throw AppError.notFound("Certificate not found");

    return {
      verification_code: c.verification_code,
      certificate_number: c.certificate_number,
      status: c.status,
      issued_at: c.issued_at,
      revoked_at: c.revoked_at,
      student_name: formatName(c),
      program_name: c.program_name,
      program_code: c.program_code ?? null,
    };
  },
  // ============ DOWNLOAD ============
  async getPdfFile(id) {
    const c = await certificateRepository.findById(id);
    if (!c) throw AppError.notFound("Certificate not found");
    if (!c.file_id) throw AppError.notFound("Certificate PDF not available");
    return fileService.getStream(c.file_id);
  },

  // ============ REVOKE ============
  async revoke(id, reason) {
    const c = await certificateRepository.findById(id);
    if (!c) throw AppError.notFound("Certificate not found");
    if (c.status !== "issued") {
      throw AppError.badRequest(`Certificate is already ${c.status}`);
    }
    return certificateRepository.revoke(id, reason);
  },
};
