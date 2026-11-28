import { Router } from "express";
import { progressionController } from "../controllers/progression.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  manualUnlockSchema,
  manualOverrideSchema,
} from "../validators/progression.validator.js";

const AUTHOR = authorize("super_admin", "instructor");

// Student-side: my progress in a batch
const myProgressRouter = Router({ mergeParams: true });
myProgressRouter.use(authenticate);
myProgressRouter.get("/", progressionController.myProgress);
myProgressRouter.post("/recompute", progressionController.myProgressRecompute);

// Instructor-side: batch progression overview + manual overrides
const batchProgressionRouter = Router({ mergeParams: true });
batchProgressionRouter.use(authenticate);
batchProgressionRouter.use(AUTHOR);
batchProgressionRouter.get("/", progressionController.batchOverview);
batchProgressionRouter.post(
  "/students/:userId/phases/:phaseId/unlock",
  validate(manualUnlockSchema),
  progressionController.unlock,
);
batchProgressionRouter.post(
  "/students/:userId/phases/:phaseId/override",
  validate(manualOverrideSchema),
  progressionController.override,
);
batchProgressionRouter.get(
  "/students/:userId/events",
  progressionController.events,
);

export { myProgressRouter, batchProgressionRouter };
