import { Router } from "express";
import multer from "multer";
import { fileController } from "../controllers/file.controller.js";
import {
  resourceController,
  checklistController,
} from "../controllers/content.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createResourceSchema,
  updateResourceSchema,
  attachResourceSchema,
  reorderResourcesSchema,
  createChecklistSchema,
  updateChecklistSchema,
  replaceItemsSchema,
  toggleItemSchema,
} from "../validators/content.validator.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
});

const AUTHOR = authorize("super_admin", "instructor");

// ---- files ----
const fileRouter = Router();

// Upload: requires auth
fileRouter.post(
  "/",
  authenticate,
  upload.single("file"),
  fileController.upload,
);

// Stream: allows EITHER bearer auth OR a valid signed URL
fileRouter.get("/:id", fileController.getStream);

// Meta + delete: requires auth
// fileRouter.get("/:id/meta", authenticate, fileController.getMeta);
fileRouter.get("/:id", fileController.getStream);
fileRouter.delete(
  "/:id",
  authenticate,
  authorize("super_admin"),
  fileController.delete,
);

// ---- resources (authoring) ----
const resourceRouter = Router();
resourceRouter.use(authenticate);
resourceRouter.post(
  "/",
  AUTHOR,
  validate(createResourceSchema),
  resourceController.create,
);
resourceRouter.get("/:id", resourceController.getById);
resourceRouter.patch(
  "/:id",
  AUTHOR,
  validate(updateResourceSchema),
  resourceController.update,
);
resourceRouter.delete("/:id", AUTHOR, resourceController.delete);

// ---- lesson-resource attachment ----
const lessonResourceRouter = Router({ mergeParams: true });
lessonResourceRouter.use(authenticate);
lessonResourceRouter.get("/", resourceController.listForLesson);
lessonResourceRouter.post(
  "/",
  AUTHOR,
  validate(attachResourceSchema),
  resourceController.attach,
);
lessonResourceRouter.delete("/:resourceId", AUTHOR, resourceController.detach);
lessonResourceRouter.patch(
  "/reorder",
  AUTHOR,
  validate(reorderResourcesSchema),
  resourceController.reorder,
);

// ---- checklists (authoring) ----
const checklistRouter = Router();
checklistRouter.use(authenticate);
checklistRouter.post(
  "/",
  AUTHOR,
  validate(createChecklistSchema),
  checklistController.create,
);
checklistRouter.get("/lesson/:lessonId", checklistController.listByLesson);
checklistRouter.get("/phase/:phaseId", checklistController.listByPhase);
checklistRouter.get("/:id", checklistController.getById);
checklistRouter.patch(
  "/:id",
  AUTHOR,
  validate(updateChecklistSchema),
  checklistController.update,
);
checklistRouter.put(
  "/:id/items",
  AUTHOR,
  validate(replaceItemsSchema),
  checklistController.replaceItems,
);
checklistRouter.delete("/:id", AUTHOR, checklistController.delete);

// student-side checklist under a batch
const batchChecklistRouter = Router({ mergeParams: true });
batchChecklistRouter.use(authenticate);
batchChecklistRouter.get("/:id", checklistController.getForStudent);
batchChecklistRouter.patch(
  "/:id/items/:itemId",
  validate(toggleItemSchema),
  checklistController.toggleItem,
);

export {
  fileRouter,
  resourceRouter,
  lessonResourceRouter,
  checklistRouter,
  batchChecklistRouter,
};
