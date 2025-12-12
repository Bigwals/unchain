import express from "express";
import { resetPassword, getProfile, uploadAvatar, refreshAccessToken, updateProfile } from "../controllers/userController";
import { authenticate } from "../middlewares/authMiddleware";
import { upload } from "../middlewares/uploads";
import { authorizeAdmin } from "../middlewares/authorizeAdmin";

const router = express.Router();

router.post("/reset-password", authenticate, resetPassword);

router.get("/profile", authenticate, getProfile);

router.post("/refresh-token", authenticate, refreshAccessToken)

router.post('/upload-avatar', upload.single('avatar'), uploadAvatar);

router.patch('/update-profile', authenticate, updateProfile);

// admin

export default router;