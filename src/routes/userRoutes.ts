import express from "express";
import { resetPassword, getProfile } from "../controllers/userController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

router.post("/reset-password", authenticate, resetPassword);
router.get("/get-profile", authenticate, getProfile);

export default router;