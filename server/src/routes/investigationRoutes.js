import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { handleSingleUpload } from "../middleware/upload.js";
import {
  createInvestigation,
  listInvestigations,
  getInvestigationById,
  deleteInvestigation,
} from "../controllers/investigationController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listInvestigations);
router.post("/", handleSingleUpload, createInvestigation);
router.get("/:id", getInvestigationById);
router.delete("/:id", deleteInvestigation);

export default router;
