import { Router } from "express";
import { certificateController } from "../controllers/certificate.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createTemplateSchema,
  updateTemplateSchema,
  issueCertificateSchema,
  revokeCertificateSchema,
} from "../validators/certificate.validator.js";
// import { certificateController } from "../controllers/certificate.controller.js";

const ADMIN = authorize("super_admin");

// Public — verify by code (no auth)
const publicRouter = Router();
publicRouter.get("/verify/:code", certificateController.verify);

// Student — my certificates
const myRouter = Router();
myRouter.use(authenticate);
myRouter.get("/", certificateController.listMy);

// Download — auth OR signed URL
const downloadRouter = Router();
downloadRouter.get("/:id/download", certificateController.download);

// Admin — everything else
const adminRouter = Router();
adminRouter.use(authenticate);
adminRouter.use(ADMIN);

adminRouter.post(
  "/templates",
  validate(createTemplateSchema),
  certificateController.createTemplate,
);
adminRouter.get("/templates", certificateController.listTemplates);
adminRouter.patch(
  "/templates/:id",
  validate(updateTemplateSchema),
  certificateController.updateTemplate,
);
adminRouter.delete("/templates/:id", certificateController.deleteTemplate);

adminRouter.post(
  "/issue",
  validate(issueCertificateSchema),
  certificateController.issue,
);
adminRouter.get("/", certificateController.listAll);
adminRouter.get("/:id", certificateController.getById);
adminRouter.post(
  "/:id/revoke",
  validate(revokeCertificateSchema),
  certificateController.revoke,
);

// Inside adminRouter, after existing routes:
adminRouter.delete("/:id", certificateController.delete);
export { publicRouter, myRouter, downloadRouter, adminRouter };
