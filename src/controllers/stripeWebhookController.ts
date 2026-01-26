// stripeWebhookController.ts

import { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../config/stripe";
import { Plan } from "../models/planModel";
import dotenv from "dotenv";

dotenv.config();

export const stripeWebhookHandler = async (req: Request, res: Response) => {
    console.log("Reached inside the stripeWebhookHandler");

    const sig = req.headers["stripe-signature"] as string;
    const secret = process.env.STRIPE_WEBHOOK_SECRET as string;

    let event: Stripe.Event;

    try {
        // ✅ req.body MUST be a Buffer
        event = stripe.webhooks.constructEvent(req.body, sig, secret);

        console.log("Stripe Event Type:", event.type);
    } catch (err: any) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    switch (event.type) {
        case "checkout.session.completed": {
            const session = event.data.object as Stripe.Checkout.Session;
            console.log("Session received:", session.id);
            break;
        }

        case "invoice.payment_succeeded":
            console.log("Recurring payment success");
            break;

        case "invoice.payment_failed":
            console.log("Payment failed");
            break;

        case "customer.subscription.deleted":
            console.log("Subscription cancelled");
            break;
    }

    res.json({ received: true });
};


// export const stripeWebhookHandler = async (req: Request, res: Response) => {
//     console.log("Reached inside the stripeWebhookHandler")
//     const payloadString = JSON.stringify(req.body);
//     const secret = process.env.STRIPE_WEBHOOK_SECRET as string;

//     // const sig = req.headers["stripe-signature"];
//     // const sig = stripe.webhooks.generateTestHeaderString(payloadString);
//     const header = stripe.webhooks.generateTestHeaderString({
//         payload: payloadString,
//         secret,
//     });
//     let event: Stripe.Event;

//     try {
//         // ⚠️ Construct the event using raw body
//         event = stripe.webhooks.constructEvent(
//             // req.body,
//             // sig,
//             // secret

//             payloadString, header, secret
//         );
//         console.log("Event", event);
//         // if (event.type === "checkout.session.completed") {
//         //     const session = event.data.object as Stripe.Checkout.Session;
//         //     console.log("Session ===>>> ", session)
//         // }
//         switch (event.type) {
//             case "checkout.session.completed": {
//                 const session = event.data.object as Stripe.Checkout.Session;
//                 console.log("Session ===>>> ", session)
//                 // return res.json({ session })
//                 // Extract info
//                 // const userId = session.metadata.userId;
//                 // const planType = session.metadata.planType;
//                 // const email = session.customer_email || "";
//                 // const subscriptionId = session.subscription?.toString() || "";
//                 // const customerId = session.customer?.toString() || "";
//                 // const priceId =
//                 //     session.display_items?.[0]?.price?.id || session.metadata.priceId || "";
//                 // const amount = (session.amount_total ?? 0) / 100; // Stripe amounts are in cents

//                 // // Save to DB
//                 // await Plan.create({
//                 //     userId,
//                 //     name: planType,
//                 //     email,
//                 //     pricePaid: amount.toString(),
//                 //     priceId,
//                 //     customerId,
//                 //     subscriptionId,
//                 //     date: new Date(),
//                 // });

//                 break;
//             }

//             case "invoice.payment_succeeded":
//                 // Optional: update subscription status, log payment
//                 break;

//             case "invoice.payment_failed":
//                 // Optional: notify user to update card
//                 break;

//             case "customer.subscription.deleted":
//                 // Optional: mark subscription inactive in DB
//                 const subDeleted = event.data.object as Stripe.Subscription;
//                 await Plan.updateMany(
//                     { subscriptionId: subDeleted.id },
//                     { isDeleted: true }
//                 );
//                 break;
//         }
//     } catch (err: any) {
//         console.error("Webhook signature verification failed:", err.message);
//         return res.status(400).send(`Webhook Error: ${err.message}`);
//     }

//     try {
//         switch (event.type) {
//             case "checkout.session.completed": {
//                 const session = event.data.object as Stripe.Checkout.Session;
//                 console.log("Session ===>>> ", session)
//                 // return res.json({ session })
//                 // Extract info
//                 // const userId = session.metadata.userId;
//                 // const planType = session.metadata.planType;
//                 // const email = session.customer_email || "";
//                 // const subscriptionId = session.subscription?.toString() || "";
//                 // const customerId = session.customer?.toString() || "";
//                 // const priceId =
//                 //     session.display_items?.[0]?.price?.id || session.metadata.priceId || "";
//                 // const amount = (session.amount_total ?? 0) / 100; // Stripe amounts are in cents

//                 // // Save to DB
//                 // await Plan.create({
//                 //     userId,
//                 //     name: planType,
//                 //     email,
//                 //     pricePaid: amount.toString(),
//                 //     priceId,
//                 //     customerId,
//                 //     subscriptionId,
//                 //     date: new Date(),
//                 // });

//                 break;
//             }

//             case "invoice.payment_succeeded":
//                 // Optional: update subscription status, log payment
//                 break;

//             case "invoice.payment_failed":
//                 // Optional: notify user to update card
//                 break;

//             case "customer.subscription.deleted":
//                 // Optional: mark subscription inactive in DB
//                 const subDeleted = event.data.object as Stripe.Subscription;
//                 await Plan.updateMany(
//                     { subscriptionId: subDeleted.id },
//                     { isDeleted: true }
//                 );
//                 break;
//         }

//         res.json({ received: true });
//     } catch (error) {
//         console.error("Error handling webhook event:", error);
//         res.status(500).send("Internal Server Error");
//     }
// };
