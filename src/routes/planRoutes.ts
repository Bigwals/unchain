import express from "express";
import { purchasePlan, changeCard, updatePlan, cancelPlan } from "../controllers/planController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

// router.post("/create-checkout-session", authenticate, purchasePlan);
router.post("/create-checkout-session", purchasePlan);
router.post("/change-card", authenticate, changeCard);
router.patch("/update", authenticate, updatePlan);
router.patch("/cancel", authenticate, cancelPlan);

export default router;