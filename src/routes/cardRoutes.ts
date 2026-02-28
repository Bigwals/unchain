import express from "express";
import {
    createCard, updateCard, getAllCards, getSingleCard, deleteCard, deleteMedia, updateStatus, viewCard
} from "../controllers/cardController";
import { authenticate } from "../middlewares/authMiddleware";
import { upload } from "../middlewares/uploads";
import { authorizeAdmin } from "../middlewares/authorizeAdmin";

// import { uploadAndValidate } from "../middlewares/uploads";

const router = express.Router();

router.post("/create-card", authenticate, createCard);
router.patch("/update-card/:cardId", authenticate, updateCard);
router.patch("/update-status", authenticate, updateStatus);
router.get("/get-all-cards", authenticate, getAllCards);
router.get("/get-single-card", authenticate, getSingleCard);
// router.get("/view-card", viewCard)
router.delete("/delete-card/:cardId", authenticate, deleteCard)
router.delete("/delete-media", authenticate, deleteMedia)

// router.delete("/delete-mediagroup")
export default router;