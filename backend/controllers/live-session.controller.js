import { liveSessionService } from "../services/live-session.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const liveSessionController = {
  listByBatch: asyncHandler(async (req, res) => {
    const data = await liveSessionService.listByBatch(
      req.params.batchId,
      req.query,
    );
    return sendSuccess(res, { data });
  }),

  listMine: asyncHandler(async (req, res) => {
    const data = await liveSessionService.listForUser(req.user.sub, req.query);
    return sendSuccess(res, { data });
  }),

  getById: asyncHandler(async (req, res) => {
    const data = await liveSessionService.getById(req.params.id);
    return sendSuccess(res, { data });
  }),

  create: asyncHandler(async (req, res) => {
    const data = await liveSessionService.create(
      req.params.batchId,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { status: 201, data });
  }),

  update: asyncHandler(async (req, res) => {
    const data = await liveSessionService.update(req.params.id, req.body);
    return sendSuccess(res, { data });
  }),

  cancel: asyncHandler(async (req, res) => {
    const data = await liveSessionService.cancel(req.params.id);
    return sendSuccess(res, { data });
  }),

  delete: asyncHandler(async (req, res) => {
    await liveSessionService.delete(req.params.id);
    return res.status(204).send();
  }),

  getAttendance: asyncHandler(async (req, res) => {
    const data = await liveSessionService.getAttendance(req.params.id);
    return sendSuccess(res, { data });
  }),

  markAttendance: asyncHandler(async (req, res) => {
    const data = await liveSessionService.markAttendance(
      req.params.id,
      req.body.entries,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),
};
