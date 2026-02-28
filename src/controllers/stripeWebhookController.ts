// stripeWebhookController.ts

import { Request, Response } from "express";
import Stripe from "stripe";
import { stripe } from "../config/stripe";
import { Plan } from "../models/planModel";
import { CardInfo } from "../models/cardInfoModel";
import dotenv from "dotenv";
import { now } from "mongoose";
import axios from "axios";
import { User } from "../models/userModel";
import { normalizePlanName } from "../constants/pricingConfig";

dotenv.config();

export const stripeWebhookHandler = async (req: Request, res: Response) => {
    console.log("Reached inside stripeWebhookHandler");

    const isActivatableSubscriptionStatus = (status: Stripe.Subscription.Status) =>
        status === "active" || status === "trialing";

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
            // old
            // case "checkout.session.completed": {
            //     const session = event.data.object as Stripe.Checkout.Session;

            //     if (!session.subscription) {
            //         console.warn("Checkout completed without subscription");
            //         break;
            //     }

            //     // 🔁 Retrieve subscription from Stripe
            //     const subscription = await stripe.subscriptions.retrieve(
            //         session.subscription as string
            //     ) as Stripe.Subscription;

            //     const now = Math.floor(Date.now() / 1000);

            //     console.log("session---->>>>", session);
            //     console.log("subscription---->>>>", subscription);
            //     console.log("user metadata---->>>>", session.metadata);

            //     // ✅ Use Stripe period dates (IMPORTANT)
            //     // const currentPeriodStart = subscription.current_period_start;
            //     // const currentPeriodEnd = subscription.current_period_end;

            //     // const invoice = await stripe.invoices.retrieve(
            //     //     subscription.latest_invoice as string
            //     // );

            //     const invoice = await stripe.invoices.retrieve(
            //         subscription.latest_invoice as string,
            //         {
            //             expand: ["payment_intent"],
            //         }
            //     );

            //     const primaryLine = invoice.lines.data[0];

            //     console.log("primaryLine ====>>>> ", primaryLine);

            //     const currentPeriodStart = new Date(primaryLine.period.start * 1000);
            //     const currentPeriodEnd = new Date(primaryLine.period.end * 1000);

            //     // 👤 Name parsing
            //     const fullName = session.customer_details?.name?.trim() || "";
            //     const [firstName, ...rest] = fullName.split(" ");
            //     const lastName = rest.join(" ") || null;

            //     // 🧾 Plan DB payload
            //     const planData = {
            //         userId: session.metadata?.userId,
            //         phone: session.metadata?.phone,
            //         planType: session.metadata?.basePlan, // e.g. basic / pro
            //         addons: session.metadata?.addons, // e.g. basic / pro
            //         name: fullName || null,
            //         email: session.customer_details?.email || null,

            //         pricePaid: session.amount_total
            //             ? (session.amount_total / 100).toString()
            //             : "0",

            //         priceId: subscription.items.data[0].price.id,
            //         customerId: session.customer as string,
            //         subscriptionId: subscription.id,
            //         status: subscription.status,

            //         currentPeriodStart,
            //         currentPeriodEnd,

            //         latestInvoice: subscription.latest_invoice as string,
            //         currency: session.currency,
            //         paymentMethod: "card",
            //     };

            //     // 🧠 Prevent duplicate inserts (Stripe retries webhooks)
            //     await Plan.updateOne(
            //         { subscriptionId: subscription.id },
            //         { $set: planData },
            //         { upsert: true }
            //     );

            //     await User.findByIdAndUpdate(
            //         { _id: session.metadata?.userId },
            //         { $set: { isPaymentSucceed: true } },
            //         { upsert: true }
            //     )

            //     // 📤 GHL contact payload
            //     const ghlPayload = {
            //         firstName: firstName || "Customer",
            //         lastName: lastName,
            //         email: session.customer_details?.email || undefined,
            //         phone: session.customer_details?.phone || undefined,
            //         locationId: process.env.GHL_LOCATION_ID
            //     };

            //     // 🚀 Send to GHL
            //     try {
            //         await axios.post(
            //             "https://services.leadconnectorhq.com/contacts/",
            //             ghlPayload,
            //             {
            //                 headers: {
            //                     Authorization: `Bearer ${process.env.GHL_API_TOKEN}`,
            //                     Accept: "application/json",
            //                     "Content-Type": "application/json",
            //                     "Version": "2021-07-28"
            //                 },
            //             }
            //         );
            //     } catch (err) {
            //         console.error("GHL contact creation failed:", err);
            //     }

            //     break;
            // }

            // new
            case "checkout.session.completed": {
                const session = event.data.object as Stripe.Checkout.Session;

                if (!session.subscription || !session.customer) {
                    console.warn("Checkout completed without subscription/customer");
                    break;
                }

                /* ============================
                   Retrieve Subscription
                ============================ */

                const subscription = await stripe.subscriptions.retrieve(
                    session.subscription as string
                );

                const isPaymentCompleted =
                    session.payment_status === "paid" ||
                    session.payment_status === "no_payment_required";

                if (!isPaymentCompleted || !isActivatableSubscriptionStatus(subscription.status)) {
                    console.warn(
                        `Skipping activation for checkout session ${session.id}. payment_status=${session.payment_status}, subscription_status=${subscription.status}`
                    );
                    break;
                }

                /* ============================
                   Retrieve Invoice (for period dates)
                ============================ */

                const invoice = await stripe.invoices.retrieve(
                    subscription.latest_invoice as string
                );

                const primaryLine = invoice.lines.data[0];

                const currentPeriodStart = new Date(primaryLine.period.start * 1000);
                const currentPeriodEnd = new Date(primaryLine.period.end * 1000);

                /* ============================
                   🔑 RETRIEVE CUSTOMER (KEY STEP)
                ============================ */

                const customer = await stripe.customers.retrieve(
                    session.customer as string
                ) as Stripe.Customer;

                const paymentMethodId =
                    typeof customer.invoice_settings?.default_payment_method === "string"
                        ? customer.invoice_settings.default_payment_method
                        : customer.invoice_settings?.default_payment_method?.id || null;

                console.log("paymentMethodId-->>", paymentMethodId)
                /* ============================
                   Name Parsing
                ============================ */

                const fullName = session.customer_details?.name?.trim() || "";
                const [firstName, ...rest] = fullName.split(" ");
                const lastName = rest.join(" ") || null;

                /* ============================
                   Plan DB Payload
                ============================ */

                const planData = {
                    userId: session.metadata?.userId,
                    phone: session.metadata?.phone,
                    planType: session.metadata?.basePlan,
                    addons: session.metadata?.addons
                        ? JSON.parse(session.metadata.addons)
                        : [],

                    name: fullName || null,
                    email: session.customer_details?.email || null,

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
                    paymentMethodId: paymentMethodId, // ✅ THIS IS WHAT YOU NEED
                    cancelAt: null,
                    updatedAt: new Date(),
                };

                /* ============================
                   Upsert Plan
                ============================ */

                // const userId = session.metadata?.userId;

                await Plan.updateOne(
                    { subscriptionId: subscription.id },
                    { $set: planData },
                    { upsert: true }
                );

                const metadataPlan = normalizePlanName(session.metadata?.basePlan || "") || "forever free";
                const metadataAddons = session.metadata?.addons
                    ? JSON.parse(session.metadata.addons)
                    : [];

                if (session.metadata?.cardId) {
                    await CardInfo.findByIdAndUpdate(session.metadata.cardId, {
                        type: metadataPlan,
                        planType: metadataPlan,
                        subscriptionId: subscription.id,
                        status: subscription.status,
                        addons: metadataAddons,
                        subscriptionStartDate: currentPeriodStart,
                    });
                }

                if (session.metadata?.basePlan == 'active') {
                    await User.findByIdAndUpdate(
                        session.metadata?.userId,
                        { $set: { planAvailed: "Reach Active", isPaymentSucceed: true } }
                    );
                }
                else if (session.metadata?.basePlan == 'accelerator') {
                    await User.findByIdAndUpdate(
                        session.metadata?.userId,
                        { $set: { planAvailed: "Reach Accelerator", isPaymentSucceed: true } }
                    );
                }
                console.log("✅ Subscription created:", subscription.id);
                console.log("✅ Payment Method:", paymentMethodId);

                break;
            }

            // old
            // case "invoiceitem.created": {
            //     const invoice = event.data.object as Stripe.Invoice;
            //     console.log("Recurring payment success:", invoice.id);
            //     break;
            // }        

            // new
            case "invoice.payment_succeeded": {
                const invoice = event.data.object as Stripe.Invoice & {
                    subscription: string;
                };

                if (!invoice.subscription) break;

                const pricePaid =
                    invoice.amount_paid
                        ? (invoice.amount_paid / 100).toString()
                        : "0";

                await Plan.updateOne(
                    { subscriptionId: invoice.subscription },
                    {
                        $set: {
                            pricePaid,
                            latestInvoice: invoice.id,
                        },
                    }
                );

                console.log("Updated pricePaid:", pricePaid);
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

            case "payment_method.attached": {
                const paymentMethod = event.data.object as Stripe.PaymentMethod;

                if (!paymentMethod.customer) break;

                await Plan.updateOne(
                    { customerId: paymentMethod.customer },
                    {
                        $set: {
                            paymentMethodId: paymentMethod.id,
                            paymentMethod: paymentMethod.type,
                            updatedAt: new Date(),
                        },
                    }
                );

                console.log("Payment method updated:", paymentMethod.id);
                break;
            }

            case "customer.subscription.updated": {
                const subscription = event.data.object as Stripe.Subscription & {
                    current_period_start: number;
                    current_period_end: number;
                };

                const userId = subscription.metadata?.userId;

                if (!userId) {
                    console.warn("Subscription updated but userId missing in metadata");
                    break;
                }

                await Plan.updateOne(
                    { subscriptionId: subscription.id },
                    {
                        $set: {
                            subscriptionId: subscription.id,
                            planType: subscription.metadata?.basePlan,
                            addons: subscription.metadata?.addons
                                ? JSON.parse(subscription.metadata.addons)
                                : [],
                            priceId: subscription.items.data[0].price.id,
                            status: subscription.status,
                            currentPeriodStart: new Date(subscription.current_period_start * 1000),
                            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
                            updatedAt: new Date(),
                        },
                    }
                );

                if (!isActivatableSubscriptionStatus(subscription.status)) {
                    console.warn(
                        `Skipping user plan update for subscription ${subscription.id} due to status ${subscription.status}`
                    );
                    break;
                }

                const existingPlan = await Plan.exists({ subscriptionId: subscription.id });
                if (!existingPlan) {
                    console.warn(
                        `Skipping user plan update for subscription ${subscription.id} because plan record does not exist`
                    );
                    break;
                }

                // ✅ Update User table only for active/trialing subscriptions
                if (subscription.metadata.basePlan == 'active') {
                    await User.findByIdAndUpdate(
                        userId,
                        {
                            $set: {
                                planAvailed: "Reach Active",
                            },
                        }
                    );
                }
                else if (subscription.metadata.basePlan == 'accelerator') {
                    await User.findByIdAndUpdate(
                        userId,
                        {
                            $set: {
                                planAvailed: "Reach Accelerator",
                            },
                        }
                    );
                }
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


// // stripeWebhookController.ts

// import { Request, Response } from "express";
// import Stripe from "stripe";
// import { stripe } from "../config/stripe";
// import { Plan } from "../models/planModel";
// import dotenv from "dotenv";
// import { now } from "mongoose";
// import axios from "axios";
// import { User } from "../models/userModel";
// import { CardInfo } from "../models/cardInfoModel";
// import { normalizePlanName } from "../constants/pricingConfig";

// dotenv.config();

// export const stripeWebhookHandler = async (req: Request, res: Response) => {
//     console.log("Reached inside stripeWebhookHandler");

//     const sig = req.headers["stripe-signature"] as string;
//     const secret = process.env.STRIPE_WEBHOOK_SECRET as string;

//     let event: Stripe.Event;

//     try {
//         // ⚠️ req.body MUST be raw Buffer (no bodyParser.json)
//         event = stripe.webhooks.constructEvent(req.body, sig, secret);
//         console.log("Stripe Event:", event.type);
//     } catch (err: any) {
//         console.error("Webhook signature verification failed:", err.message);
//         return res.status(400).send(`Webhook Error: ${err.message}`);
//     }

//     try {
//         switch (event.type) {
//             // old
//             // case "checkout.session.completed": {
//             //     const session = event.data.object as Stripe.Checkout.Session;

//             //     if (!session.subscription) {
//             //         console.warn("Checkout completed without subscription");
//             //         break;
//             //     }

//             //     // 🔁 Retrieve subscription from Stripe
//             //     const subscription = await stripe.subscriptions.retrieve(
//             //         session.subscription as string
//             //     ) as Stripe.Subscription;

//             //     const now = Math.floor(Date.now() / 1000);

//             //     console.log("session---->>>>", session);
//             //     console.log("subscription---->>>>", subscription);
//             //     console.log("user metadata---->>>>", session.metadata);

//             //     // ✅ Use Stripe period dates (IMPORTANT)
//             //     // const currentPeriodStart = subscription.current_period_start;
//             //     // const currentPeriodEnd = subscription.current_period_end;

//             //     // const invoice = await stripe.invoices.retrieve(
//             //     //     subscription.latest_invoice as string
//             //     // );

//             //     const invoice = await stripe.invoices.retrieve(
//             //         subscription.latest_invoice as string,
//             //         {
//             //             expand: ["payment_intent"],
//             //         }
//             //     );

//             //     const primaryLine = invoice.lines.data[0];

//             //     console.log("primaryLine ====>>>> ", primaryLine);

//             //     const currentPeriodStart = new Date(primaryLine.period.start * 1000);
//             //     const currentPeriodEnd = new Date(primaryLine.period.end * 1000);

//             //     // 👤 Name parsing
//             //     const fullName = session.customer_details?.name?.trim() || "";
//             //     const [firstName, ...rest] = fullName.split(" ");
//             //     const lastName = rest.join(" ") || null;

//             //     // 🧾 Plan DB payload
//             //     const planData = {
//             //         userId: session.metadata?.userId,
//             //         phone: session.metadata?.phone,
//             //         planType: session.metadata?.basePlan, // e.g. basic / pro
//             //         addons: session.metadata?.addons, // e.g. basic / pro
//             //         name: fullName || null,
//             //         email: session.customer_details?.email || null,

//             //         pricePaid: session.amount_total
//             //             ? (session.amount_total / 100).toString()
//             //             : "0",

//             //         priceId: subscription.items.data[0].price.id,
//             //         customerId: session.customer as string,
//             //         subscriptionId: subscription.id,
//             //         status: subscription.status,

//             //         currentPeriodStart,
//             //         currentPeriodEnd,

//             //         latestInvoice: subscription.latest_invoice as string,
//             //         currency: session.currency,
//             //         paymentMethod: "card",
//             //     };

//             //     // 🧠 Prevent duplicate inserts (Stripe retries webhooks)
//             //     await Plan.updateOne(
//             //         { subscriptionId: subscription.id },
//             //         { $set: planData },
//             //         { upsert: true }
//             //     );

//             //     await User.findByIdAndUpdate(
//             //         { _id: session.metadata?.userId },
//             //         { $set: { isPaymentSucceed: true } },
//             //         { upsert: true }
//             //     )

//             //     // 📤 GHL contact payload
//             //     const ghlPayload = {
//             //         firstName: firstName || "Customer",
//             //         lastName: lastName,
//             //         email: session.customer_details?.email || undefined,
//             //         phone: session.customer_details?.phone || undefined,
//             //         locationId: process.env.GHL_LOCATION_ID
//             //     };

//             //     // 🚀 Send to GHL
//             //     try {
//             //         await axios.post(
//             //             "https://services.leadconnectorhq.com/contacts/",
//             //             ghlPayload,
//             //             {
//             //                 headers: {
//             //                     Authorization: `Bearer ${process.env.GHL_API_TOKEN}`,
//             //                     Accept: "application/json",
//             //                     "Content-Type": "application/json",
//             //                     "Version": "2021-07-28"
//             //                 },
//             //             }
//             //         );
//             //     } catch (err) {
//             //         console.error("GHL contact creation failed:", err);
//             //     }

//             //     break;
//             // }

//             // new
//             case "checkout.session.completed": {
//                 const session = event.data.object as Stripe.Checkout.Session;

//                 if (!session.subscription || !session.customer) {
//                     console.warn("Checkout completed without subscription/customer");
//                     break;
//                 }

//                 /* ============================
//                    Retrieve Subscription
//                 ============================ */

//                 const subscription = await stripe.subscriptions.retrieve(
//                     session.subscription as string
//                 );

//                 /* ============================
//                    Retrieve Invoice (for period dates)
//                 ============================ */

//                 const invoice = await stripe.invoices.retrieve(
//                     subscription.latest_invoice as string
//                 );

//                 const primaryLine = invoice.lines.data[0];

//                 const currentPeriodStart = new Date(primaryLine.period.start * 1000);
//                 const currentPeriodEnd = new Date(primaryLine.period.end * 1000);

//                 /* ============================
//                    🔑 RETRIEVE CUSTOMER (KEY STEP)
//                 ============================ */

//                 const customer = await stripe.customers.retrieve(
//                     session.customer as string
//                 ) as Stripe.Customer;

//                 const paymentMethodId =
//                     typeof customer.invoice_settings?.default_payment_method === "string"
//                         ? customer.invoice_settings.default_payment_method
//                         : customer.invoice_settings?.default_payment_method?.id || null;

//                 console.log("paymentMethodId-->>", paymentMethodId)
//                 /* ============================
//                    Name Parsing
//                 ============================ */

//                 const fullName = session.customer_details?.name?.trim() || "";
//                 const [firstName, ...rest] = fullName.split(" ");
//                 const lastName = rest.join(" ") || null;

//                 /* ============================
//                    Plan DB Payload
//                 ============================ */

//                 const normalizedPlan = normalizePlanName(session.metadata?.basePlan) || session.metadata?.basePlan;
//                 const setupFeeCharged = session.metadata?.setupFeeCharged === "true";

//                 const planData = {
//                     userId: session.metadata?.userId,
//                     cardId: session.metadata?.cardId,
//                     phone: session.metadata?.phone,
//                     planType: normalizedPlan,
//                     addons: session.metadata?.addons
//                         ? JSON.parse(session.metadata.addons)
//                         : [],

//                     name: fullName || null,
//                     email: session.customer_details?.email || null,

//                     pricePaid: session.amount_total
//                         ? (session.amount_total / 100).toString()
//                         : "0",

//                     priceId: subscription.items.data[0].price.id,
//                     customerId: session.customer as string,
//                     subscriptionId: subscription.id,
//                     status: subscription.status,

//                     currentPeriodStart,
//                     currentPeriodEnd,

//                     latestInvoice: subscription.latest_invoice as string,
//                     currency: session.currency,

//                     paymentMethod: "card",
//                     paymentMethodId: paymentMethodId, // ✅ THIS IS WHAT YOU NEED
//                     cancelAt: null,
//                     updatedAt: new Date(),
//                 };

//                 /* ============================
//                    Upsert Plan
//                 ============================ */

//                 // const userId = session.metadata?.userId;

//                 await Plan.updateOne(
//                     { subscriptionId: subscription.id },
//                     { $set: planData },
//                     { upsert: true }
//                 );

//                 // ✅ Update card-level subscription state (setup fee is per-card)
//                 if (session.metadata?.cardId) {
//                     await CardInfo.findByIdAndUpdate(
//                         session.metadata.cardId,
//                         {
//                             planType: normalizedPlan,
//                             type: normalizedPlan,
//                             subscriptionStartDate: currentPeriodStart,
//                             subscriptionId: subscription.id,  // ✅ SAVE SUBSCRIPTION ID
//                             ...(setupFeeCharged ? { hasPaidSetupFee: true } : {}),
//                         }
//                     );
//                 }

//                 // if (session.metadata?.basePlan == 'active') {
//                 //     await User.findByIdAndUpdate(
//                 //         session.metadata?.userId,
//                 //         { $set: { planAvailed: "Growth", isPaymentSucceed: true } }
//                 //     );
//                 // }
//                 // else 
//                 if (normalizedPlan) {
//                     await User.findByIdAndUpdate(
//                         session.metadata?.userId,
//                         { $set: { planAvailed: normalizedPlan, isPaymentSucceed: true } }
//                     );
//                 }
//                 console.log("✅ Subscription created:", subscription.id);
//                 console.log("✅ Payment Method:", paymentMethodId);

//                 break;
//             }

//             // old
//             // case "invoiceitem.created": {
//             //     const invoice = event.data.object as Stripe.Invoice;
//             //     console.log("Recurring payment success:", invoice.id);
//             //     break;
//             // }        

//             // new
//             case "invoice.payment_succeeded": {
//                 const invoice = event.data.object as Stripe.Invoice & {
//                     subscription: string;
//                 };

//                 if (!invoice.subscription) break;

//                 const pricePaid =
//                     invoice.amount_paid
//                         ? (invoice.amount_paid / 100).toString()
//                         : "0";

//                 await Plan.updateOne(
//                     { subscriptionId: invoice.subscription },
//                     {
//                         $set: {
//                             pricePaid,
//                             latestInvoice: invoice.id,
//                         },
//                     }
//                 );

//                 console.log("Updated pricePaid:", pricePaid);
//                 break;
//             }

//             case "invoice.payment_failed": {
//                 const invoice = event.data.object as Stripe.Invoice;
//                 console.log("Payment failed:", invoice.id);
//                 break;
//             }

//             case "customer.subscription.deleted": {
//                 const subscription = event.data.object as Stripe.Subscription;

//                 await Plan.updateMany(
//                     { subscriptionId: subscription.id },
//                     { status: "canceled", isDeleted: true }
//                 );

//                 console.log("Subscription cancelled:", subscription.id);
//                 break;
//             }

//             case "payment_method.attached": {
//                 const paymentMethod = event.data.object as Stripe.PaymentMethod;

//                 if (!paymentMethod.customer) break;

//                 await Plan.updateOne(
//                     { customerId: paymentMethod.customer },
//                     {
//                         $set: {
//                             paymentMethodId: paymentMethod.id,
//                             paymentMethod: paymentMethod.type,
//                             updatedAt: new Date(),
//                         },
//                     }
//                 );

//                 console.log("Payment method updated:", paymentMethod.id);
//                 break;
//             }

//             case "customer.subscription.updated": {
//                 const subscription = event.data.object as Stripe.Subscription & {
//                     current_period_start: number;
//                     current_period_end: number;
//                 };

//                 const userId = subscription.metadata?.userId;
//                 const normalizedPlan = normalizePlanName(subscription.metadata?.basePlan) || subscription.metadata?.basePlan;

//                 if (!userId) {
//                     console.warn("Subscription updated but userId missing in metadata");
//                     break;
//                 }

//                 await Plan.updateOne(
//                     { subscriptionId: subscription.id },
//                     {
//                         $set: {
//                             subscriptionId: subscription.id,
//                             planType: normalizedPlan,
//                             addons: subscription.metadata?.addons
//                                 ? JSON.parse(subscription.metadata.addons)
//                                 : [],
//                             priceId: subscription.items.data[0].price.id,
//                             status: subscription.status,
//                             currentPeriodStart: new Date(subscription.current_period_start * 1000),
//                             currentPeriodEnd: new Date(subscription.current_period_end * 1000),
//                             updatedAt: new Date(),
//                         },
//                     }
//                 );

//                 // ✅ Update User table
//                 if (normalizedPlan) {
//                     await User.findByIdAndUpdate(
//                         userId,
//                         {
//                             $set: {
//                                 planAvailed: normalizedPlan,
//                             },
//                         }
//                     );
//                 }
//                 break;
//             }

//             default:
//                 console.log("Unhandled event type:", event.type);
//         }

//         return res.json({ received: true });
//     } catch (err) {
//         console.error("Webhook handler error:", err);
//         return res.status(500).json({ error: "Webhook processing failed" });
//     }
// };
