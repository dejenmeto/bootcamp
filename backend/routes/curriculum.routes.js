import { Router } from "express";
import {
  versionController,
  phaseController,
  weekController,
  sessionController,
  lessonController,
  treeController,
} from "../controllers/curriculum.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createVersionSchema,
  updateVersionSchema,
  createPhaseSchema,
  updatePhaseSchema,
  createWeekSchema,
  updateWeekSchema,
  createSessionSchema,
  updateSessionSchema,
  createLessonSchema,
  updateLessonSchema,
} from "../validators/curriculum.validator.js";

const AUTHOR_ROLES = authorize("super_admin", "instructor");

// ---- versions (nested under programs) ----
const versionRouter = Router({ mergeParams: true });
versionRouter.use(authenticate);
versionRouter.get("/", versionController.list);
versionRouter.get("/:id", versionController.getById);
versionRouter.post(
  "/",
  AUTHOR_ROLES,
  validate(createVersionSchema),
  versionController.create,
);
versionRouter.patch(
  "/:id",
  AUTHOR_ROLES,
  validate(updateVersionSchema),
  versionController.update,
);
versionRouter.post("/:id/publish", AUTHOR_ROLES, versionController.publish);
versionRouter.post("/:id/archive", AUTHOR_ROLES, versionController.archive);
versionRouter.delete("/:id", AUTHOR_ROLES, versionController.delete);

// ---- phases (nested under versions) ----
const phaseRouter = Router({ mergeParams: true });
phaseRouter.use(authenticate);
phaseRouter.get("/", phaseController.list);
phaseRouter.get("/:id", phaseController.getById);
phaseRouter.post(
  "/",
  AUTHOR_ROLES,
  validate(createPhaseSchema),
  phaseController.create,
);
phaseRouter.patch(
  "/:id",
  AUTHOR_ROLES,
  validate(updatePhaseSchema),
  phaseController.update,
);
phaseRouter.delete("/:id", AUTHOR_ROLES, phaseController.delete);

// ---- weeks (nested under phases) ----
const weekRouter = Router({ mergeParams: true });
weekRouter.use(authenticate);
weekRouter.get("/", weekController.list);
weekRouter.get("/:id", weekController.getById);
weekRouter.post(
  "/",
  AUTHOR_ROLES,
  validate(createWeekSchema),
  weekController.create,
);
weekRouter.patch(
  "/:id",
  AUTHOR_ROLES,
  validate(updateWeekSchema),
  weekController.update,
);
weekRouter.delete("/:id", AUTHOR_ROLES, weekController.delete);

// ---- sessions (nested under weeks) ----
const sessionRouter = Router({ mergeParams: true });
sessionRouter.use(authenticate);
sessionRouter.get("/", sessionController.list);
sessionRouter.get("/:id", sessionController.getById);
sessionRouter.post(
  "/",
  AUTHOR_ROLES,
  validate(createSessionSchema),
  sessionController.create,
);
sessionRouter.patch(
  "/:id",
  AUTHOR_ROLES,
  validate(updateSessionSchema),
  sessionController.update,
);
sessionRouter.delete("/:id", AUTHOR_ROLES, sessionController.delete);

// ---- lessons (nested under sessions) ----
const lessonRouter = Router({ mergeParams: true });
lessonRouter.use(authenticate);
lessonRouter.get("/", lessonController.list);
lessonRouter.get("/:id", lessonController.getById);
lessonRouter.post(
  "/",
  AUTHOR_ROLES,
  validate(createLessonSchema),
  lessonController.create,
);
lessonRouter.patch(
  "/:id",
  AUTHOR_ROLES,
  validate(updateLessonSchema),
  lessonController.update,
);
lessonRouter.delete("/:id", AUTHOR_ROLES, lessonController.delete);

// ---- tree (composite read) ----
const treeRouter = Router({ mergeParams: true });
treeRouter.use(authenticate);
treeRouter.get("/", treeController.getByVersion);
const lessonSingleRouter = Router();
lessonSingleRouter.use(authenticate);
lessonSingleRouter.get("/:id", async (req, res, next) => {
  try {
    // find the lesson's session first
    const { query } = await import("../config/db.js");
    const {
      rows: [lesson],
    } = await query(
      `SELECT l.*, s.title AS session_title, w.title AS week_title,
              ph.title AS phase_title, ph.curriculum_version_id
         FROM curriculum_lessons l
         JOIN curriculum_sessions s ON s.id = l.session_id
         JOIN curriculum_weeks w ON w.id = s.week_id
         JOIN curriculum_phases ph ON ph.id = w.phase_id
        WHERE l.id = $1`,
      [req.params.id],
    );
    if (!lesson)
      return res
        .status(404)
        .json({ error: { code: "NOT_FOUND", message: "Lesson not found" } });
    return res.json({ data: lesson });
  } catch (err) {
    next(err);
  }
});

export {
  versionRouter,
  phaseRouter,
  weekRouter,
  sessionRouter,
  lessonRouter,
  treeRouter,
  lessonSingleRouter,
};
