import { Router } from "express";
import { admissionController } from "../controllers/admission.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  submitApplicationSchema,
  listAdmissionsQuerySchema,
  reviewApplicationSchema,
  approveAndEnrollSchema,
} from "../validators/admission.validator.js";

// ---------- public / applicant ----------
const applicantRouter = Router();
applicantRouter.use(authenticate);

// Any authenticated user can see the public program + apply
applicantRouter.get("/programs/:code", admissionController.getPublicProgram);
applicantRouter.post(
  "/programs/:code/apply",
  validate(submitApplicationSchema),
  admissionController.submit,
);
applicantRouter.get("/my-applications", admissionController.myApplications);

// ---------- admin ----------
const adminRouter = Router();
adminRouter.use(authenticate);
adminRouter.use(authorize("super_admin"));

adminRouter.get(
  "/",
  validate(listAdmissionsQuerySchema, "query"),
  admissionController.list,
);
adminRouter.get("/:id", admissionController.getById);
adminRouter.post(
  "/:id/review",
  validate(reviewApplicationSchema),
  admissionController.review,
);
adminRouter.post(
  "/:id/enroll",
  validate(approveAndEnrollSchema),
  admissionController.approveAndEnroll,
);

export { applicantRouter, adminRouter };
