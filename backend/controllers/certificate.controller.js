import { certificateService } from "../services/certificate.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";
import { verifyFileSignature } from "../utils/signed-url.js";

export const certificateController = {
  // ---------- templates ----------
  createTemplate: asyncHandler(async (req, res) => {
    const t = await certificateService.createTemplate(req.body);
    return sendSuccess(res, { status: 201, data: t });
  }),

  listTemplates: asyncHandler(async (req, res) => {
    const list = await certificateService.listTemplates();
    return sendSuccess(res, { data: list });
  }),

  updateTemplate: asyncHandler(async (req, res) => {
    const t = await certificateService.updateTemplate(req.params.id, req.body);
    return sendSuccess(res, { data: t });
  }),

  deleteTemplate: asyncHandler(async (req, res) => {
    await certificateService.deleteTemplate(req.params.id);
    return res.status(204).send();
  }),

  // ---------- issue ----------
  issue: asyncHandler(async (req, res) => {
    const c = await certificateService.issueCertificate(req.body, req.user.sub);
    return sendSuccess(res, { status: 201, data: c });
  }),

  // ---------- read ----------
  getById: asyncHandler(async (req, res) => {
    const c = await certificateService.getById(req.params.id);
    return sendSuccess(res, { data: c });
  }),

  listMy: asyncHandler(async (req, res) => {
    const list = await certificateService.listMy(req.user.sub);
    return sendSuccess(res, { data: list });
  }),

  listAll: asyncHandler(async (req, res) => {
    const list = await certificateService.listAll(req.query);
    return sendSuccess(res, { data: list });
  }),

  // ---------- verify (public) ----------
  verify: asyncHandler(async (req, res) => {
    const data = await certificateService.verifyByCode(req.params.code);
    return sendSuccess(res, { data });
  }),

  // ---------- download ----------
  download: asyncHandler(async (req, res) => {
    // Allow download via auth OR signed URL
    const id = req.params.id;
    const { sig, expires } = req.query;
    let authorized = false;

    if (sig && expires && verifyFileSignature(id, expires, sig)) {
      authorized = true;
    } else {
      const header = req.headers.authorization ?? "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : null;
      if (token) {
        try {
          const { verifyAccessToken } = await import("../utils/token.js");
          verifyAccessToken(token);
          authorized = true;
        } catch {
          /* ignore */
        }
      }
    }

    if (!authorized) {
      throw AppError.unauthorized("Missing access token or invalid signature");
    }

    const { file, stream } = await certificateService.getPdfFile(id);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${file.original_name}"`,
    );
    res.setHeader("Cache-Control", "private, max-age=3600");
    stream.pipe(res);
  }),

  // ---------- revoke ----------
  revoke: asyncHandler(async (req, res) => {
    const c = await certificateService.revoke(req.params.id, req.body.reason);
    return sendSuccess(res, { data: c });
  }),
  delete: asyncHandler(async (req, res) => {
    const { query } = await import("../config/db.js");
    const certId = req.params.id;

    // Get file_id before deleting
    const {
      rows: [cert],
    } = await query("SELECT file_id FROM certificates WHERE id = $1", [certId]);

    if (!cert) {
      return res.status(404).json({
        error: { code: "NOT_FOUND", message: "Certificate not found" },
      });
    }

    // Delete certificate row
    await query("DELETE FROM certificates WHERE id = $1", [certId]);

    // Delete the PDF file from storage
    if (cert.file_id) {
      await query("DELETE FROM stored_files WHERE id = $1", [cert.file_id]);
    }

    return res.status(204).send();
  }),
};
