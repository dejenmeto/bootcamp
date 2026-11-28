import { Router } from "express";
import { roleController } from "../controllers/role.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { setPermissionsSchema } from "../validators/role.validator.js";

const router = Router();

router.get("/", authenticate, roleController.list);
router.get("/:id", authenticate, roleController.getById);
router.put(
  "/:id/permissions",
  authenticate,
  authorize("super_admin"),
  validate(setPermissionsSchema),
  roleController.setPermissions,
);

export default router;
