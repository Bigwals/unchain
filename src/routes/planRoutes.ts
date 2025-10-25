import express from "express";
import { purchasePlan } from "../controllers/planController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

router.post("/purchase", authenticate, purchasePlan);

export default router;