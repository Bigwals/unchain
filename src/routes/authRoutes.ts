import express from "express";
import { register, verifyEmail, resendToken, forgotPassword, login } from "../controllers/authController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

router.post("/register", register);
router.post("/forgot-password", forgotPassword);
router.get("/verify-email", verifyEmail);
router.post("/resend-token", resendToken);
router.post("/login", login);

export default router;