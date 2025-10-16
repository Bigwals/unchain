import express from "express";
import { resetPassword, getProfile, myProfile } from "../controllers/userController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

router.post("/reset-password", authenticate, resetPassword);
router.get("/profile", authenticate, getProfile);

router.get("/my-profile", authenticate, myProfile);
export default router;