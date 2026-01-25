import { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../config/stripe";
import { Plan } from "../models/planModel";

export const stripeWebhookHandler = async (req: Request, res: Response) => {
  console.log("🔥 Reached inside stripeWebhookHandler");

  const sig = req.headers["stripe-signature"] as string;
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error("❌ Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log("✅ Event received:", event.type);

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      console.log("💳 Checkout Session:", session.id);
      break;
    }

    case "invoice.payment_succeeded": {
      console.log("💰 Invoice payment succeeded");
      break;
    }

    case "invoice.payment_failed": {
      console.log("⚠️ Invoice payment failed");
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      await Plan.updateMany(
        { subscriptionId: subscription.id },
        { isDeleted: true }
      );
      console.log("🛑 Subscription canceled:", subscription.id);
      break;
    }
  }

  res.status(200).json({ received: true });
};
