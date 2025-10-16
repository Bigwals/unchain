import express from "express";
import { register, verifyEmail, resendOTP, login } from "../controllers/authController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

router.post("/register", register);
// router.post("/verify-email", verifyOTP);
router.get("/verify-email", verifyEmail);
router.post("/resend-otp", resendOTP);
router.post("/login", login);

export default router;