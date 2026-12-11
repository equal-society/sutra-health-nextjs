import { Router } from "express";
import { createHealthScreening, listHealthScreenings } from "../controllers/healthScreeningsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

// Public: patient submits health screening
router.post("/", createHealthScreening);

// Admin: list/export screenings
router.get("/", requireAdmin, listHealthScreenings);

export default router;
