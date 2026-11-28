import { learningService } from "../services/learning.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const learningController = {
  myBatches: asyncHandler(async (req, res) => {
    const data = await learningService.myBatches(req.user.sub);
    return sendSuccess(res, { data });
  }),

  getBatchDetail: asyncHandler(async (req, res) => {
    const data = await learningService.getBatchDetail(
      req.user.sub,
      req.params.batchId,
    );
    return sendSuccess(res, { data });
  }),

  getCurriculum: asyncHandler(async (req, res) => {
    const data = await learningService.getCurriculum(
      req.user.sub,
      req.params.batchId,
    );
    return sendSuccess(res, { data });
  }),

  getLesson: asyncHandler(async (req, res) => {
    const data = await learningService.getLesson(
      req.user.sub,
      req.params.batchId,
      req.params.lessonId,
    );
    return sendSuccess(res, { data });
  }),

  markComplete: asyncHandler(async (req, res) => {
    const data = await learningService.markComplete(
      req.user.sub,
      req.params.batchId,
      req.params.lessonId,
    );
    return sendSuccess(res, { data });
  }),

  markInProgress: asyncHandler(async (req, res) => {
    const data = await learningService.markInProgress(
      req.user.sub,
      req.params.batchId,
      req.params.lessonId,
    );
    return sendSuccess(res, { data });
  }),
};
