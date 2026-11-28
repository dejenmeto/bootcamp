import { Router } from "express";
import { userController } from "../controllers/user.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  listUsersQuerySchema,
  createUserSchema,
  updateUserSchema,
  setRolesSchema,
} from "../validators/user.validator.js";

const router = Router();

router.use(authenticate);

// 1. SELF-SERVICE ROUTE (Must be before /:id)
router.patch("/me", userController.updateMyProfile);

// 2. All admin operations below this point
router.get(
  "/",
  authorize("super_admin"),
  validate(listUsersQuerySchema, "query"),
  userController.list,
);

router.post(
  "/",
  authorize("super_admin"),
  validate(createUserSchema),
  userController.create,
);

router.get("/:id", authorize("super_admin"), userController.getById);

router.patch(
  "/:id",
  authorize("super_admin"),
  validate(updateUserSchema),
  userController.update,
);

router.delete("/:id", authorize("super_admin"), userController.delete);
router.delete("/me", userController.deleteMyAccount);
router.post(
  "/:id/reactivate",
  authorize("super_admin"),
  userController.reactivate,
);
router.put(
  "/:id/roles",
  authorize("super_admin"),
  validate(setRolesSchema),
  userController.setRoles,
);

export default router;
