import express from "express";
import { resetPassword, getProfile, myProfile, uploadAvatar } from "../controllers/userController";
import { authenticate } from "../middlewares/authMiddleware";
import { upload } from "../middlewares/uploads";

const router = express.Router();

router.post("/reset-password", authenticate, resetPassword);
router.get("/profile", authenticate, getProfile);

router.post('/upload-avatar', upload.single('avatar'), uploadAvatar);

router.get("/my-profile", authenticate, myProfile);
export default router;