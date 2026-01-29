// stripeWebhookController.ts

import { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../config/stripe";
import { Plan } from "../models/planModel";
import dotenv from "dotenv";
import { now } from "mongoose";

dotenv.config();

export const stripeWebhookHandler = async (req: Request, res: Response) => {
    console.log("Reached inside the stripeWebhookHandler");
    console.log("Stripe Webhook Secret", process.env.STRIPE_WEBHOOK_SECRET);
    // return res.send("Reached the module");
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
    const now = Math.floor(Date.now() / 1000);
    const periodEnd = now + 30 * 24 * 60 * 60; // e.g., +30 days
    switch (event.type) {
        case "checkout.session.completed": {
            const session = event.data.object as Stripe.Checkout.Session;
            console.log("Session received:", session.id);

            // const session = await stripe.checkout.sessions.retrieve(sessionId);

            // 2️⃣ Get Subscription
            const subscription = await stripe.subscriptions.retrieve(
                session.subscription as string
            );

            // 3️⃣ Prepare data for DB
            const planData = {
                userId: session.metadata?.userId,
                planType: session.metadata?.planType,
                name: session.customer_details?.name,
                email: session.customer_details?.email,
                phone: session.customer_details?.phone ?? null,

                pricePaid: (session.amount_total! / 100).toString(),
                priceId: subscription.items.data[0].price.id,

                customerId: session.customer as string,
                subscriptionId: subscription.id,

                status: subscription.status, // active, past_due, canceled

                currentPeriodStart: now,
                currentPeriodEnd: periodEnd,
                // currentPeriodStart: new Date(
                //     subscription?.current_period_start * 1000
                // ),
                // currentPeriodEnd: new Date(
                //     subscription?.current_period_end * 1000
                // ),

                latestInvoice: subscription.latest_invoice as string,
                currency: session.currency,

                paymentMethod: "card", // optional (can be enhanced later)
            };

            // 4️⃣ Save to DB
            await Plan.create(planData);

            res.send("Subscription Success");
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
