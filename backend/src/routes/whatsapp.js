import { Router } from "express";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  sendHealthReportWhatsApp,
  trackWhatsAppClick,
} from "../controllers/whatsappController.js";

const router = Router();

// Public endpoint called by the website when the WhatsApp icon is clicked.
// It records only click metadata (page/url/time) - never the phone number.
router.post("/click", trackWhatsAppClick);

// Admin endpoint: sends the dynamic assessment report to the patient's
// registered WhatsApp number from the latest saved responses.
router.post("/send-report", requireAdmin, sendHealthReportWhatsApp);

export default router;
