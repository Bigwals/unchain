import { Router } from "express";
import bodyParser from "body-parser";
import { stripeWebhookHandler } from "../controllers/stripeWebhookController";

const router = Router();

// Stripe requires raw body for signature verification
router.post(
  "/webhook",
  bodyParser.raw({ type: "application/json" }),
  stripeWebhookHandler
);

export default router;
