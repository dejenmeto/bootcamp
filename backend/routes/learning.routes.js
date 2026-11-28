import { Router } from "express";
import { learningController } from "../controllers/learning.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";
import { checklistService } from "../services/checklist.service.js";
import { query } from "../config/db.js";

const router = Router();
router.use(authenticate);

router.get("/batches", learningController.myBatches);
router.get("/batches/:batchId", learningController.getBatchDetail);
router.get("/batches/:batchId/curriculum", learningController.getCurriculum);
router.get("/batches/:batchId/lessons/:lessonId", learningController.getLesson);
router.post(
  "/batches/:batchId/lessons/:lessonId/complete",
  learningController.markComplete,
);
router.post(
  "/batches/:batchId/lessons/:lessonId/in-progress",
  learningController.markInProgress,
);

// Student checklist visibility for a lesson
router.get(
  "/batches/:batchId/lessons/:lessonId/checklists",
  asyncHandler(async (req, res) => {
    const {
      rows: [enrollment],
    } = await query(
      `SELECT id FROM batch_enrollments
        WHERE batch_id = $1 AND user_id = $2 AND status = 'active'`,
      [req.params.batchId, req.user.sub],
    );
    if (!enrollment) {
      return res.status(403).json({
        error: { code: "FORBIDDEN", message: "Not enrolled in this batch" },
      });
    }
    const checklists = await checklistService.listByLesson(req.params.lessonId);
    const enriched = await Promise.all(
      checklists.map((c) =>
        checklistService.getForStudent(c.id, req.params.batchId, req.user.sub),
      ),
    );
    return sendSuccess(res, { data: enriched });
  }),
);

export default router;
