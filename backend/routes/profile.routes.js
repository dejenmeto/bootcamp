import { Router } from "express";
import { profileController } from "../controllers/profile.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { updateProfileSchema } from "../validators/profile.validator.js";

const router = Router();

router.get("/public", profileController.getPublic);
router.get("/", authenticate, profileController.get);

router.patch(
  "/",
  authenticate,
  authorize("super_admin"),
  validate(updateProfileSchema),
  profileController.update,
);

export default router;
