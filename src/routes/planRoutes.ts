import express from "express";
import { purchasePlan, updatePlan, cancelPlan } from "../controllers/planController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

// router.post("/create-checkout-session", authenticate, purchasePlan);
router.post("/create-checkout-session", purchasePlan);
router.patch("/update", authenticate, updatePlan);
router.patch("/cancel", authenticate, cancelPlan);

export default router;