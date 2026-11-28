import {
  versionService,
  phaseService,
  weekService,
  sessionService,
  lessonService,
  treeService,
} from "../services/curriculum.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const versionController = {
  list: asyncHandler(async (req, res) => {
    const data = await versionService.listByProgram(req.params.programId);
    return sendSuccess(res, { data });
  }),
  getById: asyncHandler(async (req, res) => {
    const data = await versionService.getById(req.params.id);
    return sendSuccess(res, { data });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await versionService.create(
      req.params.programId,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { status: 201, data });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await versionService.update(req.params.id, req.body);
    return sendSuccess(res, { data });
  }),
  publish: asyncHandler(async (req, res) => {
    const data = await versionService.publish(req.params.id);
    return sendSuccess(res, { data });
  }),
  archive: asyncHandler(async (req, res) => {
    const data = await versionService.archive(req.params.id);
    return sendSuccess(res, { data });
  }),
  delete: asyncHandler(async (req, res) => {
    await versionService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const phaseController = {
  list: asyncHandler(async (req, res) => {
    const data = await phaseService.listByVersion(req.params.versionId);
    return sendSuccess(res, { data });
  }),
  getById: asyncHandler(async (req, res) => {
    const data = await phaseService.getById(req.params.id);
    return sendSuccess(res, { data });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await phaseService.create(req.params.versionId, req.body);
    return sendSuccess(res, { status: 201, data });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await phaseService.update(req.params.id, req.body);
    return sendSuccess(res, { data });
  }),
  delete: asyncHandler(async (req, res) => {
    await phaseService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const weekController = {
  list: asyncHandler(async (req, res) => {
    const data = await weekService.listByPhase(req.params.phaseId);
    return sendSuccess(res, { data });
  }),
  getById: asyncHandler(async (req, res) => {
    const data = await weekService.getById(req.params.id);
    return sendSuccess(res, { data });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await weekService.create(req.params.phaseId, req.body);
    return sendSuccess(res, { status: 201, data });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await weekService.update(req.params.id, req.body);
    return sendSuccess(res, { data });
  }),
  delete: asyncHandler(async (req, res) => {
    await weekService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const sessionController = {
  list: asyncHandler(async (req, res) => {
    const data = await sessionService.listByWeek(req.params.weekId);
    return sendSuccess(res, { data });
  }),
  getById: asyncHandler(async (req, res) => {
    const data = await sessionService.getById(req.params.id);
    return sendSuccess(res, { data });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await sessionService.create(req.params.weekId, req.body);
    return sendSuccess(res, { status: 201, data });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await sessionService.update(req.params.id, req.body);
    return sendSuccess(res, { data });
  }),
  delete: asyncHandler(async (req, res) => {
    await sessionService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const lessonController = {
  list: asyncHandler(async (req, res) => {
    const data = await lessonService.listBySession(req.params.sessionId);
    return sendSuccess(res, { data });
  }),
  getById: asyncHandler(async (req, res) => {
    const data = await lessonService.getById(req.params.id);
    return sendSuccess(res, { data });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await lessonService.create(req.params.sessionId, req.body);
    return sendSuccess(res, { status: 201, data });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await lessonService.update(req.params.id, req.body);
    return sendSuccess(res, { data });
  }),
  delete: asyncHandler(async (req, res) => {
    await lessonService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const treeController = {
  getByVersion: asyncHandler(async (req, res) => {
    const data = await treeService.getByVersion(req.params.versionId);
    return sendSuccess(res, { data });
  }),
};
