import { Router } from "express";
import authRoutes from "./auth.routes.js";
import profileRoutes from "./profile.routes.js";
import roleRoutes from "./role.routes.js";
import permissionRoutes from "./permission.routes.js";
import userRoutes from "./user.routes.js";
import { categoryRouter, programRouter } from "./program.routes.js";
import { authenticate } from "../middleware/authenticate.js";
import { liveSessionController } from "../controllers/live-session.controller.js";
import {
  versionRouter,
  phaseRouter,
  weekRouter,
  sessionRouter,
  lessonRouter,
  lessonSingleRouter,
  treeRouter,
} from "./curriculum.routes.js";
import { batchRouter, groupRouter } from "./batch.routes.js";
import {
  applicantRouter,
  adminRouter as adminAdmissionsRouter,
} from "./admission.routes.js";
import learningRoutes from "./learning.routes.js";
import {
  batchLiveSessionRouter,
  liveSessionRouter,
} from "./live-session.routes.js";
import {
  fileRouter,
  resourceRouter,
  lessonResourceRouter,
  checklistRouter,
  batchChecklistRouter,
} from "./content.routes.js";
import {
  phaseAssessmentRouter,
  assessmentRouter,
  batchAssessmentRouter,
} from "./assessment.routes.js";
import {
  myProgressRouter,
  batchProgressionRouter,
} from "./progression.routes.js";
import {
  programProjectRouter,
  projectRouter,
  studentProjectRouter,
} from "./project.routes.js";

import {
  publicRouter as publicCertificateRouter,
  myRouter as myCertificateRouter,
  downloadRouter as certificateDownloadRouter,
  adminRouter as adminCertificateRouter,
} from "./certificate.routes.js";

import {
  programFeeRouter,
  financeRouter,
  myFinanceRouter,
} from "./finance.routes.js";
import {
  notificationRouter,
  adminNotificationRouter,
  auditRouter,
} from "./notification.routes.js";
import { departmentRouter, employeeRouter, leaveRouter } from "./hr.routes.js";
import passwordResetRoutes from "./password-reset.routes.js";
import emailVerificationRoutes from "./email-verification.routes.js";
const router = Router();

router.use("/auth", authRoutes);
router.use("/profile", profileRoutes);
router.use("/roles", roleRoutes);
router.use("/permissions", permissionRoutes);
router.use("/users", userRoutes);
router.use("/program-categories", categoryRouter);
router.use("/programs", programRouter);

// curriculum
router.use("/programs/:programId/curriculum-versions", versionRouter);
router.use("/curriculum-versions/:versionId/phases", phaseRouter);
router.use("/curriculum-versions/:versionId/tree", treeRouter);
router.use("/curriculum-phases/:phaseId/weeks", weekRouter);
router.use("/curriculum-weeks/:weekId/sessions", sessionRouter);
router.use("/curriculum-sessions/:sessionId/lessons", lessonRouter);

// batches — group member routes must be mounted BEFORE batchRouter
// (since batchRouter mounts /batches which would otherwise swallow these)
router.use("/batches/:id/groups", groupRouter);
router.use("/batches", batchRouter);
// mount batch live session routes before the general live session routes, so that
router.use("/batches/:batchId/live-sessions", batchLiveSessionRouter);
router.use("/live-sessions", liveSessionRouter);
// another
router.use("/apply", applicantRouter);
router.use("/admissions", adminAdmissionsRouter);
router.use("/learning", learningRoutes);
// Add these two mount lines:
router.use("/batches/:batchId/live-sessions", batchLiveSessionRouter);
router.use("/live-sessions", liveSessionRouter);
// Also add student route:
router.use(
  "/learning/upcoming-sessions",
  authenticate,
  liveSessionController.listMine,
);
// file and resource routes
router.use("/files", fileRouter);
router.use("/resources", resourceRouter);
router.use("/curriculum-lessons/:lessonId/resources", lessonResourceRouter);
router.use("/checklists", checklistRouter);
router.use("/learning/batches/:batchId/checklists", batchChecklistRouter);
router.use("/curriculum-lessons", lessonSingleRouter);
router.use("/curriculum-phases/:phaseId/assessments", phaseAssessmentRouter);
router.use("/assessments", assessmentRouter);
router.use("/learning/batches/:batchId/assessments", batchAssessmentRouter);
router.use("/learning/batches/:batchId/progress", myProgressRouter);
router.use("/batches/:batchId/progress", batchProgressionRouter);
router.use("/programs/:programId/projects", programProjectRouter);
router.use("/projects", projectRouter);
router.use("/learning/batches/:batchId/projects", studentProjectRouter);
// certificate
router.use("/certificates", publicCertificateRouter); // /api/certificates/verify/:code
router.use("/certificates", certificateDownloadRouter); // /api/certificates/:id/download
router.use("/certificates", adminCertificateRouter); // /api/certificates (list, issue, etc.)
router.use("/learning/my-certificates", myCertificateRouter); // /api/learning/my-certificates

// finance
router.use("/programs/:programId/fee-structures", programFeeRouter);
router.use("/finance", financeRouter);
router.use("/learning/my-finance", myFinanceRouter);
// notification
router.use("/notifications", notificationRouter);
router.use("/admin/notifications", adminNotificationRouter);
router.use("/admin/audit", auditRouter);
// hr
router.use("/departments", departmentRouter);
router.use("/employees", employeeRouter);
router.use("/leave", leaveRouter);
// email
router.use("/password-reset", passwordResetRoutes);
router.use("/email-verification", emailVerificationRoutes);
export default router;
