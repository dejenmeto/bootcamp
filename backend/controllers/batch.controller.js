import { batchService } from "../services/batch.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const batchController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await batchService.list(req.query);
    return sendSuccess(res, { data, meta });
  }),
  getById: asyncHandler(async (req, res) => {
    const data = await batchService.getById(req.params.id);
    return sendSuccess(res, { data });
  }),
  create: asyncHandler(async (req, res) => {
    const data = await batchService.create(req.body, req.user.sub);
    return sendSuccess(res, { status: 201, data });
  }),
  update: asyncHandler(async (req, res) => {
    const data = await batchService.update(req.params.id, req.body);
    return sendSuccess(res, { data });
  }),
  delete: asyncHandler(async (req, res) => {
    await batchService.delete(req.params.id);
    return res.status(204).send();
  }),

  listEnrollments: asyncHandler(async (req, res) => {
    const data = await batchService.listEnrollments(req.params.id);
    return sendSuccess(res, { data });
  }),
  enroll: asyncHandler(async (req, res) => {
    const data = await batchService.enrollStudent(
      req.params.id,
      req.body.user_id,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),
  removeEnrollment: asyncHandler(async (req, res) => {
    const data = await batchService.removeEnrollment(
      req.params.id,
      req.params.enrollmentId,
    );
    return sendSuccess(res, { data });
  }),

  transfer: asyncHandler(async (req, res) => {
    const data = await batchService.transferStudent(
      req.body.source_enrollment_id,
      req.body.destination_batch_id,
      req.user.sub,
      req.body.reason,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),

  listStaff: asyncHandler(async (req, res) => {
    const data = await batchService.listStaff(req.params.id);
    return sendSuccess(res, { data });
  }),
  assignStaff: asyncHandler(async (req, res) => {
    const data = await batchService.assignStaff(
      req.params.id,
      req.body.user_id,
      req.body.assignment_type,
      req.user.sub,
    );
    return sendSuccess(res, { data });
  }),
  endStaff: asyncHandler(async (req, res) => {
    const data = await batchService.endStaffAssignment(
      req.params.id,
      req.params.assignmentId,
    );
    return sendSuccess(res, { data });
  }),

  listGroups: asyncHandler(async (req, res) => {
    const data = await batchService.listGroups(req.params.id);
    return sendSuccess(res, { data });
  }),
  createGroup: asyncHandler(async (req, res) => {
    const data = await batchService.createGroup(req.params.id, req.body);
    return sendSuccess(res, { status: 201, data });
  }),
  listGroupMembers: asyncHandler(async (req, res) => {
    const data = await batchService.listGroupMembers(req.params.groupId);
    return sendSuccess(res, { data });
  }),
  addGroupMember: asyncHandler(async (req, res) => {
    const data = await batchService.addGroupMember(
      req.params.groupId,
      req.body.user_id,
    );
    return sendSuccess(res, { status: 201, data });
  }),
  removeGroupMember: asyncHandler(async (req, res) => {
    await batchService.removeGroupMember(
      req.params.groupId,
      req.params.membershipId,
    );
    return res.status(204).send();
  }),
};
