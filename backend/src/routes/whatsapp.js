import { Router } from "express";
import { trackWhatsAppClick } from "../controllers/whatsappController.js";

const router = Router();

// Public endpoint called by the website when the WhatsApp icon is clicked.
// It records only click metadata (page/url/time) - never the phone number.
router.post("/click", trackWhatsAppClick);

export default router;
