import { Router } from "express";
import {
  notificationController,
  auditController,
} from "../controllers/notification.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  updatePreferenceSchema,
  broadcastSchema,
  auditQuerySchema,
} from "../validators/notification.validator.js";

// User notifications
const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get("/", notificationController.list);
notificationRouter.get("/unread-count", notificationController.unreadCount);
notificationRouter.post("/mark-all-read", notificationController.markAllRead);
notificationRouter.patch("/:id/read", notificationController.markRead);
notificationRouter.get("/preferences", notificationController.getPreferences);
notificationRouter.patch(
  "/preferences/:type",
  validate(updatePreferenceSchema),
  notificationController.updatePreference,
);

// Admin-only endpoints
const adminNotificationRouter = Router();
adminNotificationRouter.use(authenticate);
adminNotificationRouter.use(authorize("super_admin"));
adminNotificationRouter.post(
  "/broadcast",
  validate(broadcastSchema),
  notificationController.broadcast,
);

// Audit log
const auditRouter = Router();
auditRouter.use(authenticate);
auditRouter.use(authorize("super_admin"));
auditRouter.get("/", validate(auditQuerySchema, "query"), auditController.list);

export { notificationRouter, adminNotificationRouter, auditRouter };
