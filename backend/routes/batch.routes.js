import { Router } from "express";
import { batchController } from "../controllers/batch.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";
import { evaluationService } from "../services/evaluation.service.js";
import { AppError } from "../utils/app-error.js";
import {
  listBatchesQuerySchema,
  createBatchSchema,
  updateBatchSchema,
  enrollStudentSchema,
  transferStudentSchema,
  assignStaffSchema,
  createGroupSchema,
  addGroupMemberSchema,
} from "../validators/batch.validator.js";

const ADMIN = authorize("super_admin", "instructor");

// ---- batches ----
const batchRouter = Router();
batchRouter.use(authenticate);
batchRouter.use(authorize("super_admin", "instructor", "mentor"));
batchRouter.get(
  "/",
  validate(listBatchesQuerySchema, "query"),
  batchController.list,
);
batchRouter.get("/:id", batchController.getById);
batchRouter.post(
  "/",
  ADMIN,
  validate(createBatchSchema),
  batchController.create,
);
batchRouter.patch(
  "/:id",
  ADMIN,
  validate(updateBatchSchema),
  batchController.update,
);
batchRouter.delete("/:id", authorize("super_admin"), batchController.delete);

// enrollments
batchRouter.get("/:id/enrollments", batchController.listEnrollments);
batchRouter.post(
  "/:id/enrollments",
  ADMIN,
  validate(enrollStudentSchema),
  batchController.enroll,
);
batchRouter.delete(
  "/:id/enrollments/:enrollmentId",
  ADMIN,
  batchController.removeEnrollment,
);

// staff
batchRouter.get("/:id/staff", batchController.listStaff);
batchRouter.post(
  "/:id/staff",
  ADMIN,
  validate(assignStaffSchema),
  batchController.assignStaff,
);
batchRouter.delete("/:id/staff/:assignmentId", ADMIN, batchController.endStaff);

// groups
batchRouter.get("/:id/groups", batchController.listGroups);
batchRouter.post(
  "/:id/groups",
  ADMIN,
  validate(createGroupSchema),
  batchController.createGroup,
);

// transfers (top-level-ish, but mounted here for cohesion)
batchRouter.post(
  "/transfers",
  ADMIN,
  validate(transferStudentSchema),
  batchController.transfer,
);

// ---- groups (nested under batches) ----
const groupRouter = Router({ mergeParams: true });
groupRouter.use(authenticate);
groupRouter.get("/:groupId/members", batchController.listGroupMembers);
groupRouter.post(
  "/:groupId/members",
  ADMIN,
  validate(addGroupMemberSchema),
  batchController.addGroupMember,
);
batchRouter.get(
  "/:id/evaluations/groups",
  asyncHandler(async (req, res) => {
    const groups = await evaluationService.getBatchGroups(req.params.id);
    return sendSuccess(res, { data: groups });
  }),
);
groupRouter.delete(
  "/:groupId/members/:membershipId",
  ADMIN,
  batchController.removeGroupMember,
);

// ... existing routes ...
batchRouter.get(
  "/:id/evaluations/weeks",
  asyncHandler(async (req, res) => {
    const data = await evaluationService.getBatchWeeks(req.params.id);
    return sendSuccess(res, { data });
  }),
);

batchRouter.get(
  "/:id/evaluations/grid",
  asyncHandler(async (req, res) => {
    const { weekId } = req.query;
    if (!weekId) throw AppError.badRequest("weekId is required");
    const data = await evaluationService.getEvaluationGrid(
      req.params.id,
      weekId,
    );
    return sendSuccess(res, { data });
  }),
);
export { batchRouter, groupRouter };
