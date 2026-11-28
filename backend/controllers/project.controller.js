import { projectService } from "../services/project.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const projectController = {
  // ---- authoring ----
  create: asyncHandler(async (req, res) => {
    const p = await projectService.create(
      req.params.programId,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { status: 201, data: p });
  }),

  listForProgram: asyncHandler(async (req, res) => {
    const list = await projectService.listForProgram(req.params.programId);
    return sendSuccess(res, { data: list });
  }),

  getById: asyncHandler(async (req, res) => {
    const p = await projectService.getById(req.params.id);
    return sendSuccess(res, { data: p });
  }),

  update: asyncHandler(async (req, res) => {
    const p = await projectService.update(req.params.id, req.body);
    return sendSuccess(res, { data: p });
  }),

  publish: asyncHandler(async (req, res) => {
    const p = await projectService.publish(req.params.id);
    return sendSuccess(res, { data: p });
  }),

  close: asyncHandler(async (req, res) => {
    const p = await projectService.close(req.params.id);
    return sendSuccess(res, { data: p });
  }),

  delete: asyncHandler(async (req, res) => {
    await projectService.delete(req.params.id);
    return res.status(204).send();
  }),

  addMilestone: asyncHandler(async (req, res) => {
    const m = await projectService.addMilestone(req.params.id, req.body);
    return sendSuccess(res, { status: 201, data: m });
  }),

  deleteMilestone: asyncHandler(async (req, res) => {
    await projectService.deleteMilestone(req.params.milestoneId);
    return res.status(204).send();
  }),

  assignToBatch: asyncHandler(async (req, res) => {
    const a = await projectService.assignToBatch(
      req.params.id,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { status: 201, data: a });
  }),

  listSubmissions: asyncHandler(async (req, res) => {
    const list = await projectService.listSubmissions(req.params.id);
    return sendSuccess(res, { data: list });
  }),

  getSubmission: asyncHandler(async (req, res) => {
    const s = await projectService.getSubmission(req.params.submissionId);
    return sendSuccess(res, { data: s });
  }),

  reviewSubmission: asyncHandler(async (req, res) => {
    const s = await projectService.reviewSubmission(
      req.params.submissionId,
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { data: s });
  }),
};

export const studentProjectController = {
  listMyProjects: asyncHandler(async (req, res) => {
    const list = await projectService.listMyProjects(
      req.user.sub,
      req.params.batchId,
    );
    return sendSuccess(res, { data: list });
  }),

  listMySubmissions: asyncHandler(async (req, res) => {
    const list = await projectService.listMySubmissions(
      req.user.sub,
      req.params.batchId,
      req.params.projectId,
    );
    return sendSuccess(res, { data: list });
  }),

  submit: asyncHandler(async (req, res) => {
    const s = await projectService.submitProject(
      req.user.sub,
      req.params.batchId,
      req.params.projectId,
      req.body,
    );
    return sendSuccess(res, { status: 201, data: s });
  }),
};
