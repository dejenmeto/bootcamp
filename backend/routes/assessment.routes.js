import { Router } from "express";
import {
  assessmentController,
  studentAssessmentController,
} from "../controllers/assessment.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createAssessmentSchema,
  updateAssessmentSchema,
  addQuestionSchema,
  updateQuestionSchema,
  assignToBatchSchema,
  submitAttemptSchema,
  gradeAnswerSchema,
} from "../validators/assessment.validator.js";

const AUTHOR = authorize("super_admin", "instructor");

// ---- assessments under a phase ----
const phaseAssessmentRouter = Router({ mergeParams: true });
phaseAssessmentRouter.use(authenticate);
phaseAssessmentRouter.get("/", assessmentController.listForPhase);
phaseAssessmentRouter.post(
  "/",
  AUTHOR,
  validate(createAssessmentSchema),
  assessmentController.createForPhase,
);

// ---- assessment CRUD ----
const assessmentRouter = Router();
assessmentRouter.use(authenticate);

// Add this to the assessmentRouter:
assessmentRouter.get("/all", assessmentController.listAll);
assessmentRouter.get("/:id", assessmentController.getById);
assessmentRouter.patch(
  "/:id",
  AUTHOR,
  validate(updateAssessmentSchema),
  assessmentController.update,
);
assessmentRouter.post("/:id/publish", AUTHOR, assessmentController.publish);
assessmentRouter.post("/:id/close", AUTHOR, assessmentController.close);
assessmentRouter.delete("/:id", AUTHOR, assessmentController.delete);

// ---- questions ----
assessmentRouter.post(
  "/:id/questions",
  AUTHOR,
  validate(addQuestionSchema),
  assessmentController.addQuestion,
);
assessmentRouter.patch(
  "/:id/questions/:questionId",
  AUTHOR,
  validate(updateQuestionSchema),
  assessmentController.updateQuestion,
);
assessmentRouter.delete(
  "/:id/questions/:questionId",
  AUTHOR,
  assessmentController.deleteQuestion,
);

// ---- assign to batch ----
assessmentRouter.post(
  "/:id/assignments",
  AUTHOR,
  validate(assignToBatchSchema),
  assessmentController.assignToBatch,
);
assessmentRouter.get(
  "/:id/assignments",
  AUTHOR,
  assessmentController.listAssignments,
);

// ---- attempts (instructor) ----
assessmentRouter.get(
  "/:id/attempts",
  AUTHOR,
  assessmentController.listAttempts,
);
assessmentRouter.get(
  "/attempts/:attemptId",
  AUTHOR,
  assessmentController.getAttemptForGrading,
);
assessmentRouter.patch(
  "/attempts/:attemptId/answers/:answerId/grade",
  AUTHOR,
  validate(gradeAnswerSchema),
  assessmentController.gradeAnswer,
);
assessmentRouter.post(
  "/attempts/:attemptId/finalize",
  AUTHOR,
  assessmentController.finalizeGrading,
);

// ---- student attempts under a batch ----
const batchAssessmentRouter = Router({ mergeParams: true });
batchAssessmentRouter.use(authenticate);
batchAssessmentRouter.get("/", studentAssessmentController.listMyAssessments);
batchAssessmentRouter.post(
  "/:assessmentId/start",
  studentAssessmentController.startAttempt,
);
batchAssessmentRouter.post(
  "/attempts/:attemptId/submit",
  validate(submitAttemptSchema),
  studentAssessmentController.submitAttempt,
);
batchAssessmentRouter.get(
  "/attempts/:attemptId",
  studentAssessmentController.getMyAttempt,
);

export { phaseAssessmentRouter, assessmentRouter, batchAssessmentRouter };
