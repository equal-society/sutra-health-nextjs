import { Router } from "express";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  getDashboardStats,
  listCustomers,
  listMessages,
  getCustomerConversation,
} from "../controllers/adminWhatsappController.js";

const router = Router();

router.use(requireAdmin);

router.get("/stats", getDashboardStats);
router.get("/customers", listCustomers);
router.get("/messages", listMessages);
router.get("/customers/:id/conversation", getCustomerConversation);

export default router;
