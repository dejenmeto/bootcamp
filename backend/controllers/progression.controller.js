import { progressionService } from "../services/progression.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const progressionController = {
  // ---- STUDENT: my progress ----
  myProgress: asyncHandler(async (req, res) => {
    const data = await progressionService.getStudentProgress(
      req.params.batchId,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),

  myProgressRecompute: asyncHandler(async (req, res) => {
    const data = await progressionService.recomputeAllPhases(
      req.params.batchId,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),

  // ---- INSTRUCTOR: batch overview ----
  batchOverview: asyncHandler(async (req, res) => {
    const data = await progressionService.getBatchOverview(req.params.batchId);
    return sendSuccess(res, { data });
  }),

  // ---- INSTRUCTOR: manual overrides ----
  unlock: asyncHandler(async (req, res) => {
    const data = await progressionService.manualUnlock(
      req.params.batchId,
      req.params.userId,
      req.params.phaseId,
      req.body.reason,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),

  override: asyncHandler(async (req, res) => {
    const data = await progressionService.manualOverride(
      req.params.batchId,
      req.params.userId,
      req.params.phaseId,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),

  // ---- AUDIT ----
  events: asyncHandler(async (req, res) => {
    const data = await progressionService.getEvents(
      req.params.batchId,
      req.params.userId,
    );
    return sendSuccess(res, { data });
  }),
};
