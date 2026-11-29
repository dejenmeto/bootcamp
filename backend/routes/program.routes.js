import { Router } from "express";
import {
  programController,
  categoryController,
} from "../controllers/program.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createProgramSchema,
  updateProgramSchema,
  listProgramsQuerySchema,
  setStatusSchema,
  createCategorySchema,
  updateCategorySchema,
} from "../validators/program.validator.js";

// ============ categories ============
const categoryRouter = Router();
categoryRouter.use(authenticate);

categoryRouter.get("/", categoryController.list);
categoryRouter.get("/:id", categoryController.getById);
categoryRouter.post(
  "/",
  authorize("super_admin"),
  validate(createCategorySchema),
  categoryController.create,
);
categoryRouter.patch(
  "/:id",
  authorize("super_admin"),
  validate(updateCategorySchema),
  categoryController.update,
);
categoryRouter.delete(
  "/:id",
  authorize("super_admin"),
  categoryController.delete,
);

// ============ programs ============
const programRouter = Router();
programRouter.get("/public", programController.getPublicPrograms);
programRouter.use(authenticate);

programRouter.get(
  "/",
  validate(listProgramsQuerySchema, "query"),
  programController.list,
);

programRouter.use(authenticate);
// Public route - no auth required

programRouter.get("/:id", programController.getById);
programRouter.post(
  "/",
  authorize("super_admin"),
  validate(createProgramSchema),
  programController.create,
);
programRouter.patch(
  "/:id",
  authorize("super_admin"),
  validate(updateProgramSchema),
  programController.update,
);
programRouter.patch(
  "/:id/status",
  authorize("super_admin"),
  validate(setStatusSchema),
  programController.setStatus,
);
programRouter.delete(
  "/:id",
  authorize("super_admin"),
  programController.delete,
);

export { categoryRouter, programRouter };
