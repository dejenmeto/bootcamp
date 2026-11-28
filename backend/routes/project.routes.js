import { Router } from "express";
import {
  projectController,
  studentProjectController,
} from "../controllers/project.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createProjectSchema,
  updateProjectSchema,
  addMilestoneSchema,
  assignProjectSchema,
  submitProjectSchema,
  reviewSubmissionSchema,
} from "../validators/project.validator.js";

const AUTHOR = authorize("super_admin", "instructor");

// programs/:programId/projects
const programProjectRouter = Router({ mergeParams: true });
programProjectRouter.use(authenticate);
programProjectRouter.get("/", projectController.listForProgram);
programProjectRouter.post(
  "/",
  AUTHOR,
  validate(createProjectSchema),
  projectController.create,
);

// projects/:id — top-level
const projectRouter = Router();
projectRouter.use(authenticate);
projectRouter.get("/:id", projectController.getById);
projectRouter.patch(
  "/:id",
  AUTHOR,
  validate(updateProjectSchema),
  projectController.update,
);
projectRouter.post("/:id/publish", AUTHOR, projectController.publish);
projectRouter.post("/:id/close", AUTHOR, projectController.close);
projectRouter.delete("/:id", AUTHOR, projectController.delete);
projectRouter.post(
  "/:id/milestones",
  AUTHOR,
  validate(addMilestoneSchema),
  projectController.addMilestone,
);
projectRouter.delete(
  "/:id/milestones/:milestoneId",
  AUTHOR,
  projectController.deleteMilestone,
);
projectRouter.post(
  "/:id/assignments",
  AUTHOR,
  validate(assignProjectSchema),
  projectController.assignToBatch,
);
projectRouter.get(
  "/:id/submissions",
  AUTHOR,
  projectController.listSubmissions,
);

// projects/:id/submissions/:submissionId — top-level under projects
projectRouter.get(
  "/:id/submissions/:submissionId",
  AUTHOR,
  projectController.getSubmission,
);
projectRouter.post(
  "/:id/submissions/:submissionId/reviews",
  AUTHOR,
  validate(reviewSubmissionSchema),
  projectController.reviewSubmission,
);

// student side
const studentProjectRouter = Router({ mergeParams: true });
studentProjectRouter.use(authenticate);
studentProjectRouter.get("/", studentProjectController.listMyProjects);
studentProjectRouter.get(
  "/:projectId/submissions",
  studentProjectController.listMySubmissions,
);
studentProjectRouter.post(
  "/:projectId/submissions",
  validate(submitProjectSchema),
  studentProjectController.submit,
);

export { programProjectRouter, projectRouter, studentProjectRouter };
