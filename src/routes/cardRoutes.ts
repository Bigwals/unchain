import express from "express";
import { createCard, updateCard, getAllCards, getSingleCard, deleteCard, deleteMedia, updateStatus } from "../controllers/cardController";
import { authenticate } from "../middlewares/authMiddleware";
import { upload } from "../middlewares/uploads";
// import { uploadAndValidate } from "../middlewares/uploads";

const router = express.Router();

router.post("/create-card", authenticate, upload.any(), createCard);
// router.patch("/update-card", authenticate, upload, updateCard);
router.patch("/update-status", authenticate, updateStatus);
router.get("/get-all-cards", authenticate, getAllCards);
router.get("/get-single-card", authenticate, getSingleCard);
// router.get("/view-card", viewCard)
router.delete("/delete-card/:cardId", authenticate, deleteCard)
router.delete("/delete-media", authenticate, deleteMedia)
// router.delete("/delete-mediagroup")
export default router;