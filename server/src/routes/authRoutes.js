import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
} from "../controllers/authController.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

router.get("/me", requireAuth, getMe);
router.patch("/profile", requireAuth, updateProfile);
router.patch("/password", requireAuth, changePassword);

export default router;
