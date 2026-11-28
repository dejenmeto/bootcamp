import { Router } from "express";
import {
  departmentController,
  employeeController,
  leaveController,
} from "../controllers/hr.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createDepartmentSchema,
  updateDepartmentSchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  createLeaveSchema,
  reviewLeaveSchema,
} from "../validators/hr.validator.js";

const HR_ADMIN = authorize("super_admin", "hr");

// Departments — admin only
const departmentRouter = Router();
departmentRouter.use(authenticate);
departmentRouter.use(HR_ADMIN);
departmentRouter.get("/", departmentController.list);
departmentRouter.get("/:id", departmentController.getById);
departmentRouter.post(
  "/",
  validate(createDepartmentSchema),
  departmentController.create,
);
departmentRouter.patch(
  "/:id",
  validate(updateDepartmentSchema),
  departmentController.update,
);
departmentRouter.delete("/:id", departmentController.delete);

// Employees — admin only
const employeeRouter = Router();
employeeRouter.use(authenticate);
employeeRouter.use(HR_ADMIN);
employeeRouter.get("/", employeeController.list);
employeeRouter.get("/:id", employeeController.getById);
employeeRouter.post(
  "/",
  validate(createEmployeeSchema),
  employeeController.create,
);
employeeRouter.patch(
  "/:id",
  validate(updateEmployeeSchema),
  employeeController.update,
);
employeeRouter.delete("/:id", employeeController.delete);

// Leave requests
const leaveRouter = Router();
leaveRouter.use(authenticate);
leaveRouter.get("/mine", leaveController.listMine);
leaveRouter.post(
  "/requests",
  validate(createLeaveSchema),
  leaveController.request,
);
leaveRouter.get("/", HR_ADMIN, leaveController.listAll);
leaveRouter.get("/:id", HR_ADMIN, leaveController.getById);
leaveRouter.patch(
  "/:id/review",
  HR_ADMIN,
  validate(reviewLeaveSchema),
  leaveController.review,
);

export { departmentRouter, employeeRouter, leaveRouter };
