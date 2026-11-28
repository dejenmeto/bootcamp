import { admissionService } from "../services/admission.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const admissionController = {
  // ---------- applicant ----------
  getPublicProgram: asyncHandler(async (req, res) => {
    const program = await admissionService.getPublicProgram(req.params.code);
    return sendSuccess(res, { data: program });
  }),

  submit: asyncHandler(async (req, res) => {
    const application = await admissionService.submitApplication(
      req.user.sub,
      req.params.code,
      req.body,
    );
    return sendSuccess(res, { status: 201, data: application });
  }),

  myApplications: asyncHandler(async (req, res) => {
    const applications = await admissionService.getMyApplications(req.user.sub);
    return sendSuccess(res, { data: applications });
  }),

  // ---------- admin ----------
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await admissionService.list(req.query);
    return sendSuccess(res, { data, meta });
  }),

  getById: asyncHandler(async (req, res) => {
    const application = await admissionService.getById(req.params.id);
    return sendSuccess(res, { data: application });
  }),

  review: asyncHandler(async (req, res) => {
    const application = await admissionService.review(
      req.params.id,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { data: application });
  }),

  approveAndEnroll: asyncHandler(async (req, res) => {
    const application = await admissionService.approveAndEnroll(
      req.params.id,
      req.body.batch_id,
      req.user.sub,
      req.body.comments,
    );
    return sendSuccess(res, { data: application });
  }),
};
