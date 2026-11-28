import { resourceService } from "../services/resource.service.js";
import { checklistService } from "../services/checklist.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const resourceController = {
  create: asyncHandler(async (req, res) => {
    const r = await resourceService.create(req.body, req.user.sub);
    return sendSuccess(res, { status: 201, data: r });
  }),

  getById: asyncHandler(async (req, res) => {
    const r = await resourceService.getById(req.params.id);
    return sendSuccess(res, { data: r });
  }),

  update: asyncHandler(async (req, res) => {
    const r = await resourceService.update(req.params.id, req.body);
    return sendSuccess(res, { data: r });
  }),

  delete: asyncHandler(async (req, res) => {
    await resourceService.delete(req.params.id);
    return res.status(204).send();
  }),

  listForLesson: asyncHandler(async (req, res) => {
    const r = await resourceService.listForLesson(req.params.lessonId);
    return sendSuccess(res, { data: r });
  }),

  attach: asyncHandler(async (req, res) => {
    const r = await resourceService.attachToLesson(
      req.params.lessonId,
      req.body.resource_id,
      {
        sequence_number: req.body.sequence_number,
        is_required: req.body.is_required,
      },
    );
    return sendSuccess(res, { status: 201, data: r });
  }),

  detach: asyncHandler(async (req, res) => {
    await resourceService.detachFromLesson(
      req.params.lessonId,
      req.params.resourceId,
    );
    return res.status(204).send();
  }),

  reorder: asyncHandler(async (req, res) => {
    await resourceService.reorder(req.params.lessonId, req.body.ordered_ids);
    return sendSuccess(res, { data: { ok: true } });
  }),
};

export const checklistController = {
  create: asyncHandler(async (req, res) => {
    const c = await checklistService.create(req.body, req.user.sub);
    return sendSuccess(res, { status: 201, data: c });
  }),

  getById: asyncHandler(async (req, res) => {
    const c = await checklistService.getById(req.params.id);
    return sendSuccess(res, { data: c });
  }),

  listByLesson: asyncHandler(async (req, res) => {
    const c = await checklistService.listByLesson(req.params.lessonId);
    return sendSuccess(res, { data: c });
  }),

  listByPhase: asyncHandler(async (req, res) => {
    const c = await checklistService.listByPhase(req.params.phaseId);
    return sendSuccess(res, { data: c });
  }),

  update: asyncHandler(async (req, res) => {
    const c = await checklistService.update(req.params.id, req.body);
    return sendSuccess(res, { data: c });
  }),

  replaceItems: asyncHandler(async (req, res) => {
    const c = await checklistService.replaceItems(
      req.params.id,
      req.body.items,
    );
    return sendSuccess(res, { data: c });
  }),

  delete: asyncHandler(async (req, res) => {
    await checklistService.delete(req.params.id);
    return res.status(204).send();
  }),

  // student-side
  getForStudent: asyncHandler(async (req, res) => {
    const c = await checklistService.getForStudent(
      req.params.id,
      req.params.batchId,
      req.user.sub,
    );
    return sendSuccess(res, { data: c });
  }),

  toggleItem: asyncHandler(async (req, res) => {
    const result = await checklistService.toggleItem(
      req.params.id,
      req.params.itemId,
      req.params.batchId,
      req.user.sub,
      req.body.is_completed,
    );
    return sendSuccess(res, { data: result });
  }),
};
