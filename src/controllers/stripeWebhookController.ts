// stripeWebhookController.ts

import { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../config/stripe";
import { Plan } from "../models/planModel";
import dotenv from "dotenv";
import { now } from "mongoose";
import axios from "axios";

dotenv.config();

// export const stripeWebhookHandler = async (req: Request, res: Response) => {
//     console.log("Reached inside the stripeWebhookHandler");
//     console.log("Stripe Webhook Secret", process.env.STRIPE_WEBHOOK_SECRET);
//     // return res.send("Reached the module");
//     const sig = req.headers["stripe-signature"] as string;
//     const secret = process.env.STRIPE_WEBHOOK_SECRET as string;

//     let event: Stripe.Event;

//     try {
//         // ✅ req.body MUST be a Buffer
//         event = stripe.webhooks.constructEvent(req.body, sig, secret);

//         console.log("Stripe Event Type:", event.type);
//     } catch (err: any) {
//         console.error("Webhook signature verification failed:", err.message);
//         return res.status(400).send(`Webhook Error: ${err.message}`);
//     }
//     const now = Math.floor(Date.now() / 1000);
//     const periodEnd = now + 30 * 24 * 60 * 60; // e.g., +30 days

//     switch (event.type) {
//         case "checkout.session.completed": {
//             const session = event.data.object as Stripe.Checkout.Session;
//             console.log("Session received:", session.id);

//             // const session = await stripe.checkout.sessions.retrieve(sessionId);

//             // 2️⃣ Get Subscription
//             const subscription = await stripe.subscriptions.retrieve(
//                 session.subscription as string
//             );

//             // 3️⃣ Prepare data for DB
//             const planData = {
//                 userId: session.metadata?.userId,
//                 planType: session.metadata?.planType,
//                 name: session.customer_details?.name,
//                 email: session.customer_details?.email,
//                 phone: session.customer_details?.phone ?? null,

//                 pricePaid: (session.amount_total! / 100).toString(),
//                 priceId: subscription.items.data[0].price.id,

//                 customerId: session.customer as string,
//                 subscriptionId: subscription.id,

//                 status: subscription.status, // active, past_due, canceled

//                 currentPeriodStart: now,
//                 currentPeriodEnd: periodEnd,

//                 latestInvoice: subscription.latest_invoice as string,
//                 currency: session.currency,

//                 paymentMethod: "card", // optional (can be enhanced later)
//             };

//             const fullName = session.customer_details?.name?.trim() || "";
//             const [firstName, ...rest] = fullName.split(" ");
//             const lastName = rest.join(" ") || null;

//             const payload = {
//                 firstName: firstName || null,
//                 lastName: lastName || null,
//                 email: session.customer_details?.email || null,
//                 phoneNumber: session.metadata?.phoneNo || null,
//                 locationId: 'pw4d3Z7hRkBrsgupzH6i'
//             };

//             // 4️⃣ Save to DB
//             await Plan.create(planData);
//             try {
//                 await axios.post(
//                     // https://services.leadconnectorhq.com/hooks/pw4d3Z7hRkBrsgupzH6i/webhook-trigger/5e5da99a-b901-4da8-a399-71c9e3344710

//                     "https://services.leadconnectorhq.com/contacts/",
//                     payload,
//                     { headers: { "Authorization": "Bearer pit-a56f233b-8b0b-4b69-a95d-f18fe1d17e14", "Accept": "application/json", "Content-Type": "application/json" } }
//                 );
//             } catch (err) {
//                 console.error("Failed to send payload to webhook:", err);
//             }
//             res.send("Subscription Success");
//             break;
//         }

//         case "invoice.payment_succeeded":
//             console.log("Recurring payment success");
//             break;

//         case "invoice.payment_failed":
//             console.log("Payment failed");
//             break;

//         case "customer.subscription.deleted":
//             console.log("Subscription cancelled");
//             // Optional: mark subscription inactive in DB
//             const subDeleted = event.data.object as Stripe.Subscription;
//             await Plan.updateMany(
//                 { subscriptionId: subDeleted.id },
//                 { isDeleted: true }
//             );
//             break;
//     }

//     res.json({ received: true });
// };

export const stripeWebhookHandler = async (req: Request, res: Response) => {
    console.log("Reached inside stripeWebhookHandler");

    const sig = req.headers["stripe-signature"] as string;
    const secret = process.env.STRIPE_WEBHOOK_SECRET as string;

    let event: Stripe.Event;

    try {
        // ⚠️ req.body MUST be raw Buffer (no bodyParser.json)
        event = stripe.webhooks.constructEvent(req.body, sig, secret);
        console.log("Stripe Event:", event.type);
    } catch (err: any) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
        switch (event.type) {
            case "checkout.session.completed": {
                const session = event.data.object as Stripe.Checkout.Session;

                if (!session.subscription) {
                    console.warn("Checkout completed without subscription");
                    break;
                }

                // 🔁 Retrieve subscription from Stripe
                const subscription = await stripe.subscriptions.retrieve(
                    session.subscription as string
                ) as Stripe.Subscription;

                const now = Math.floor(Date.now() / 1000);

                console.log("session---->>>>", session);
                console.log("subscription---->>>>", subscription);
                console.log("user metadata---->>>>", session.metadata);

                // ✅ Use Stripe period dates (IMPORTANT)
                // const currentPeriodStart = subscription.current_period_start;
                // const currentPeriodEnd = subscription.current_period_end;

                const invoice = await stripe.invoices.retrieve(
                    subscription.latest_invoice as string
                );

                const primaryLine = invoice.lines.data[0];

                console.log("primaryLine ====>>>> ", primaryLine);

                const currentPeriodStart = new Date(primaryLine.period.start * 1000);
                const currentPeriodEnd = new Date(primaryLine.period.end * 1000);


                // 👤 Name parsing
                const fullName = session.customer_details?.name?.trim() || "";
                const [firstName, ...rest] = fullName.split(" ");
                const lastName = rest.join(" ") || null;

                // 🧾 Plan DB payload
                const planData = {
                    userId: session.metadata?.userId,
                    planType: session.metadata?.planType, // e.g. basic / pro
                    name: fullName || null,
                    email: session.customer_details?.email || null,
                    // phone: session.customer_details?.phone || null,
                    phone: session.metadata?.phone,

                    pricePaid: session.amount_total
                        ? (session.amount_total / 100).toString()
                        : "0",

                    priceId: subscription.items.data[0].price.id,
                    customerId: session.customer as string,
                    subscriptionId: subscription.id,
                    status: subscription.status,

                    currentPeriodStart,
                    currentPeriodEnd,

                    latestInvoice: subscription.latest_invoice as string,
                    currency: session.currency,
                    paymentMethod: "card",
                };

                // 🧠 Prevent duplicate inserts (Stripe retries webhooks)
                await Plan.updateOne(
                    { subscriptionId: subscription.id },
                    { $set: planData },
                    { upsert: true }
                );

                // 📤 GHL contact payload
                const ghlPayload = {
                    firstName: firstName || "Customer",
                    lastName: lastName,
                    email: session.customer_details?.email || undefined,
                    phone: session.customer_details?.phone || undefined,
                    locationId: process.env.GHL_LOCATION_ID
                };

                // 🚀 Send to GHL
                try {
                    await axios.post(
                        "https://services.leadconnectorhq.com/contacts/",
                        ghlPayload,
                        {
                            headers: {
                                Authorization: `Bearer ${process.env.GHL_API_TOKEN}`,
                                Accept: "application/json",
                                "Content-Type": "application/json",
                                "Version": "2021-07-28"
                            },
                        }
                    );
                } catch (err) {
                    console.error("GHL contact creation failed:", err);
                }

                break;
            }

            case "invoice.payment_succeeded": {
                const invoice = event.data.object as Stripe.Invoice;
                console.log("Recurring payment success:", invoice.id);
                break;
            }

            case "invoice.payment_failed": {
                const invoice = event.data.object as Stripe.Invoice;
                console.log("Payment failed:", invoice.id);
                break;
            }

            case "customer.subscription.deleted": {
                const subscription = event.data.object as Stripe.Subscription;

                await Plan.updateMany(
                    { subscriptionId: subscription.id },
                    { status: "canceled", isDeleted: true }
                );

                console.log("Subscription cancelled:", subscription.id);
                break;
            }

            default:
                console.log("Unhandled event type:", event.type);
        }

        return res.json({ received: true });
    } catch (err) {
        console.error("Webhook handler error:", err);
        return res.status(500).json({ error: "Webhook processing failed" });
    }
};
