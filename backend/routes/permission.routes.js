import { Router } from "express";
import { permissionController } from "../controllers/role.controller.js";
import { authenticate } from "../middleware/authenticate.js";

const router = Router();

router.get("/", authenticate, permissionController.list);

export default router;
