import express from "express";
import { login, logout, me, register } from "../controllers/authController.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", optionalAuth, requireAuth, me);
router.post("/logout", optionalAuth, requireAuth, logout);

export default router;
