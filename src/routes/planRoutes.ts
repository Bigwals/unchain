import express from "express";
import { 
    purchasePlan, 
    changeCard, 
    updatePlan, 
    cancelPlan,
    createSetupIntent,
    getPaymentMethods,
    purchaseWithPaymentMethod
} from "../controllers/planController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

// router.post("/create-checkout-session", authenticate, purchasePlan);
router.post("/create-checkout-session", purchasePlan);
router.post("/change-card", authenticate, changeCard);
router.patch("/update", authenticate, updatePlan);
router.patch("/cancel", authenticate, cancelPlan);

// 🔑 New payment method management routes
router.post("/setup-intent", authenticate, createSetupIntent);
router.get("/payment-methods", authenticate, getPaymentMethods);

// 🎯 NEW: Purchase with existing payment method (direct subscription)
router.post("/purchase-with-payment-method", authenticate, purchaseWithPaymentMethod);

export default router;