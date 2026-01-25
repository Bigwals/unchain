import { Router } from "express";
import { stripeWebhookHandler } from "../controllers/stripeWebhookController";

const router = Router();

// ❗ NO bodyParser here
// ❗ NO /webhook here
router.post("/", stripeWebhookHandler);

export default router;
