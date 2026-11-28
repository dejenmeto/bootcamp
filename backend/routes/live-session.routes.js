import { Router } from "express";
import { liveSessionController } from "../controllers/live-session.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createLiveSessionSchema,
  updateLiveSessionSchema,
  markAttendanceSchema,
} from "../validators/live-session.validator.js";

const AUTHOR = authorize("super_admin", "instructor", "mentor");

// Batched under /batches/:batchId/live-sessions
const batchLiveSessionRouter = Router({ mergeParams: true });
batchLiveSessionRouter.use(authenticate);
batchLiveSessionRouter.get("/", liveSessionController.listByBatch);
batchLiveSessionRouter.post(
  "/",
  AUTHOR,
  validate(createLiveSessionSchema),
  liveSessionController.create,
);

// Top-level /live-sessions
const liveSessionRouter = Router();
liveSessionRouter.use(authenticate);
liveSessionRouter.get("/mine", liveSessionController.listMine);
liveSessionRouter.get("/:id", liveSessionController.getById);
liveSessionRouter.patch(
  "/:id",
  AUTHOR,
  validate(updateLiveSessionSchema),
  liveSessionController.update,
);
liveSessionRouter.post("/:id/cancel", AUTHOR, liveSessionController.cancel);
liveSessionRouter.delete(
  "/:id",
  authorize("super_admin"),
  liveSessionController.delete,
);
liveSessionRouter.get(
  "/:id/attendance",
  AUTHOR,
  liveSessionController.getAttendance,
);
liveSessionRouter.post(
  "/:id/attendance",
  AUTHOR,
  validate(markAttendanceSchema),
  liveSessionController.markAttendance,
);

export { batchLiveSessionRouter, liveSessionRouter };
