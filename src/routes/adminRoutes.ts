import express from "express";
import {
    getAllUsersCards, getUserSingleCard, getAllUsers, getAllUsersCount
} from "../controllers/adminController";
import { authenticate } from "../middlewares/authMiddleware";
import { upload } from "../middlewares/uploads";
import { authorizeAdmin } from "../middlewares/authorizeAdmin";

// import { uploadAndValidate } from "../middlewares/uploads";

const router = express.Router();

// card

router.get("/get-all-users", authenticate, authorizeAdmin, getAllUsers);
router.get("/get-all-users-count", authenticate, authorizeAdmin, getAllUsersCount);

// user
router.get("/get-all-users-cards", authenticate, authorizeAdmin, getAllUsersCards);
router.get("/get-user-single-card", authenticate, authorizeAdmin, getUserSingleCard);

// router.delete("/delete-mediagroup")
export default router;