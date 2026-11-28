import { assessmentService } from "../services/assessment.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const assessmentController = {
  // ---------- AUTHORING ----------
  createForPhase: asyncHandler(async (req, res) => {
    const a = await assessmentService.createForPhase(
      req.params.phaseId,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { status: 201, data: a });
  }),

  listForPhase: asyncHandler(async (req, res) => {
    const list = await assessmentService.listForPhase(req.params.phaseId);
    return sendSuccess(res, { data: list });
  }),

  getById: asyncHandler(async (req, res) => {
    const a = await assessmentService.getById(req.params.id);
    return sendSuccess(res, { data: a });
  }),

  update: asyncHandler(async (req, res) => {
    const a = await assessmentService.update(req.params.id, req.body);
    return sendSuccess(res, { data: a });
  }),

  publish: asyncHandler(async (req, res) => {
    const a = await assessmentService.publish(req.params.id);
    return sendSuccess(res, { data: a });
  }),

  close: asyncHandler(async (req, res) => {
    const a = await assessmentService.close(req.params.id);
    return sendSuccess(res, { data: a });
  }),

  delete: asyncHandler(async (req, res) => {
    await assessmentService.delete(req.params.id);
    return res.status(204).send();
  }),

  // ---------- QUESTIONS ----------
  addQuestion: asyncHandler(async (req, res) => {
    const q = await assessmentService.addQuestion(req.params.id, req.body);
    return sendSuccess(res, { status: 201, data: q });
  }),

  updateQuestion: asyncHandler(async (req, res) => {
    const q = await assessmentService.updateQuestion(
      req.params.questionId,
      req.body,
    );
    return sendSuccess(res, { data: q });
  }),

  deleteQuestion: asyncHandler(async (req, res) => {
    await assessmentService.deleteQuestion(req.params.questionId);
    return res.status(204).send();
  }),

  // ---------- ASSIGN ----------
  assignToBatch: asyncHandler(async (req, res) => {
    const a = await assessmentService.assignToBatch(
      req.params.id,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { status: 201, data: a });
  }),

  listAssignments: asyncHandler(async (req, res) => {
    const list = await assessmentService.listAssignments(req.params.id);
    return sendSuccess(res, { data: list });
  }),

  // ---------- ATTEMPTS (instructor) ----------
  listAttempts: asyncHandler(async (req, res) => {
    const list = await assessmentService.listAttempts(req.params.id);
    return sendSuccess(res, { data: list });
  }),

  getAttemptForGrading: asyncHandler(async (req, res) => {
    const data = await assessmentService.getAttemptForGrading(
      req.params.attemptId,
    );
    return sendSuccess(res, { data });
  }),

  gradeAnswer: asyncHandler(async (req, res) => {
    const data = await assessmentService.gradeAnswer(
      req.params.answerId,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),

  finalizeGrading: asyncHandler(async (req, res) => {
    const data = await assessmentService.finalizeGrading(req.params.attemptId);
    return sendSuccess(res, { data });
  }),
  listAll: asyncHandler(async (req, res) => {
    const list = await assessmentService.listAll(req.query);
    return sendSuccess(res, { data: list });
  }),
};

export const studentAssessmentController = {
  listMyAssessments: asyncHandler(async (req, res) => {
    const list = await assessmentService.listMyAssessments(
      req.user.sub,
      req.params.batchId,
    );
    return sendSuccess(res, { data: list });
  }),

  startAttempt: asyncHandler(async (req, res) => {
    const attempt = await assessmentService.startAttempt(
      req.user.sub,
      req.params.batchId,
      req.params.assessmentId,
    );
    return sendSuccess(res, { status: 201, data: attempt });
  }),

  submitAttempt: asyncHandler(async (req, res) => {
    const result = await assessmentService.submitAttempt(
      req.user.sub,
      req.params.attemptId,
      req.body.answers,
    );
    return sendSuccess(res, { data: result });
  }),

  getMyAttempt: asyncHandler(async (req, res) => {
    const data = await assessmentService.getMyAttempt(
      req.user.sub,
      req.params.attemptId,
    );
    return sendSuccess(res, { data });
  }),
};
