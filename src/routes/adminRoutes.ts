import express from "express";
import {
    getAllUsersCards, getAllUsersWithAffiliate, getAllAffiliateMembers, getUserSingleCard, getAllUsers, getAllUsersCount, updateCardSeo
} from "../controllers/adminController";
import { authenticate } from "../middlewares/authMiddleware";
import { upload } from "../middlewares/uploads";
import { authorizeAdmin } from "../middlewares/authorizeAdmin";
import { login } from "../controllers/adminController";

// import { uploadAndValidate } from "../middlewares/uploads";

const router = express.Router();

// card
router.post("/login", login);

router.get("/get-all-users", authenticate, authorizeAdmin, getAllUsers);
router.get("/get-all-users-count", authenticate, authorizeAdmin, getAllUsersCount);

// user
router.get("/get-all-users-cards", authenticate, authorizeAdmin, getAllUsersCards);
router.get("/get-user-single-card", authenticate, authorizeAdmin, getUserSingleCard);

router.get("/get-all-users-with-affiliate", authenticate, authorizeAdmin, getAllUsersWithAffiliate);
router.get("/get-all-affiliate-members", authenticate, authorizeAdmin, getAllAffiliateMembers);
router.put(
    "/add-seo-tags/:cardId",
    authenticate, authorizeAdmin, updateCardSeo
);

// router.delete("/delete-mediagroup")
export default router;