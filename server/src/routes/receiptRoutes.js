import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  createReceipt,
  listReceipts,
  getReceiptById,
  updateReceiptSharing,
  deleteReceipt,
  getPublicReceiptByToken,
} from "../controllers/receiptController.js";

const router = Router();

// Public read-only share route (strictly non-PII snapshot)
router.get("/public/:token", getPublicReceiptByToken);

// Authenticated owner-scoped routes
router.use(requireAuth);
router.get("/", listReceipts);
router.post("/", createReceipt);
router.get("/:id", getReceiptById);
router.patch("/:id/share", updateReceiptSharing);
router.delete("/:id", deleteReceipt);

export default router;
