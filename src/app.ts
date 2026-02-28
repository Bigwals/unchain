// app.ts

// export default app;
import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import routes from "./routes";
import shareRoutes from "./routes/shareRoutes";
import stripeWebhookRoutes from "./routes/stripeWebhookRoutes";
import { stripe } from "./config/stripe";
import { Plan } from "./models/planModel";
import { CardInfo } from "./models/cardInfoModel";
import { normalizePlanName } from "./constants/pricingConfig";
import { now } from "mongoose";

const app = express();

// Mount Stripe webhook **first**, raw body is handled in the route
// app.use("/api/v1/stripe", stripeWebhookRoutes);

const stripeApp = express.Router();
stripeApp.use(express.raw({ type: "*/*" }));
app.use('/stripe/webhook', stripeApp);

import { stripeWebhookHandler } from "./controllers/stripeWebhookController";

stripeApp.post('/', express.raw({ type: 'application/json' }), stripeWebhookHandler);

// Normal middlewares for all other routes
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cors());
app.use(morgan("dev"));
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));
app.use("/", shareRoutes);
app.use("/api/v1", routes);

app.get("/", (req, res) => {
    res.send("Welcome to Unchain3D Backend");
});

app.get('/billing/cancel', (req, res) => {
    try {
        res.redirect('/');
    } catch (error: any) {
        // // if (error instanceof ZodError) {
        // //     return res.status(StatusCode.BAD_REQUEST).json({
        // //         message: error.issues.map(e => e.message)
        // //     });
        // // }
        // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
});

// app.get("/billing/success", async (req, res) => {
//     try {
//         console.log("=================================================");
//         console.log("🔥 BILLING SUCCESS ROUTE HIT");

//         const sessionId = req.query.session_id as string;
//         console.log("Session ID:", sessionId);

//         if (!sessionId) {
//             return res.status(400).send("Missing session_id");
//         }

//         // ⏳ Wait briefly for webhook to process (webhooks are usually instant)
//         // The webhook handler (stripeWebhookController) will create the Plan record
//         await new Promise(resolve => setTimeout(resolve, 1000));

//         // 1️⃣ Get Checkout Session
//         const session = await stripe.checkout.sessions.retrieve(sessionId);

//         // 2️⃣ Get Subscription
//         const subscription = await stripe.subscriptions.retrieve(
//             session.subscription as string
//         );

//         // 3️⃣ Check if Plan already exists (webhook may have already created it)
//         let plan = await Plan.findOne({ subscriptionId: subscription.id });

//         if (!plan) {
//             // Fallback: Create it here if webhook hasn't run yet
//             const invoice = await stripe.invoices.retrieve(
//                 subscription.latest_invoice as string
//             );
//             const primaryLine = invoice.lines.data[0];
//             const currentPeriodStart = new Date(primaryLine.period.start * 1000);
//             const currentPeriodEnd = new Date(primaryLine.period.end * 1000);

//             const normalizedPlan = normalizePlanName(session.metadata?.basePlan) || session.metadata?.basePlan;
//             const setupFeeCharged = session.metadata?.setupFeeCharged === "true";

//             const planData = {
//                 userId: session.metadata?.userId,
//                 cardId: session.metadata?.cardId,
//                 planType: normalizedPlan,
//                 name: session.customer_details?.name,
//                 email: session.customer_details?.email,
//                 phone: session.customer_details?.phone ?? null,

//                 pricePaid: (session.amount_total! / 100).toString(),
//                 priceId: subscription.items.data[0].price.id,

//                 customerId: session.customer as string,
//                 subscriptionId: subscription.id,
//                 status: subscription.status,

//                 currentPeriodStart,
//                 currentPeriodEnd,

//                 latestInvoice: subscription.latest_invoice as string,
//                 currency: session.currency,
//                 paymentMethod: "card",
//                 addons: session.metadata?.addons ? JSON.parse(session.metadata.addons) : [],
//             };

//             plan = await Plan.create(planData);

//             // ✅ ALSO UPDATE CARDINFO WITH SUBSCRIPTION ID
//             if (session.metadata?.cardId) {
//                 await CardInfo.findByIdAndUpdate(
//                     session.metadata.cardId,
//                     {
//                         planType: normalizedPlan,
//                         type: normalizedPlan,
//                         subscriptionId: subscription.id,
//                         subscriptionStartDate: currentPeriodStart,
//                         ...(setupFeeCharged ? { hasPaidSetupFee: true } : {}),
//                     }
//                 );
//                 console.log(`✅ Updated CardInfo ${session.metadata.cardId} with subscriptionId`);
//             }
//         }

//         res.send("Subscription Success");
//     } catch (error: any) {
//         console.error("Billing success error:", error.message);
//         res.status(500).send("Subscription processing failed");
//     }
// });
app.get("/billing/success", async (req, res) => {
    try {
        console.log("=================================================");
        console.log("🔥 BILLING SUCCESS ROUTE HIT");

        const sessionId = req.query.session_id as string;
        console.log("Session ID:", sessionId);

        if (!sessionId) {
            return res.status(400).send("Missing session_id");
        }

        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (!session.subscription) {
            console.log("❌ No subscription found");
            return res.status(400).send("No subscription created");
        }

        const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
        );

        console.log("✅ Subscription ID:", subscription.id);

        let plan = await Plan.findOne({ subscriptionId: subscription.id });

        if (!plan) {
            console.log("⚠️ Plan not found, creating fallback plan");

            const invoice = await stripe.invoices.retrieve(
                subscription.latest_invoice as string
            );

            const primaryLine = invoice.lines.data[0];
            const currentPeriodStart = new Date(primaryLine.period.start * 1000);
            const currentPeriodEnd = new Date(primaryLine.period.end * 1000);

            plan = await Plan.create({
                userId: session.metadata?.userId,
                cardId: session.metadata?.cardId,
                planType: session.metadata?.basePlan,
                subscriptionId: subscription.id,
                status: subscription.status,
                currentPeriodStart,
                currentPeriodEnd,
                customerId: session.customer as string,
                priceId: subscription.items.data[0].price.id,
                currency: session.currency,
            });

            console.log("✅ Plan created manually");
        }

        // ✅ ALWAYS UPDATE CARDINFO (IMPORTANT FIX)
        if (session.metadata?.cardId) {
            const normalizedPlan = normalizePlanName(session.metadata?.basePlan || "") || "forever free";
            const updatedCard = await CardInfo.findByIdAndUpdate(
                session.metadata.cardId,
                {
                    type: normalizedPlan,
                    planType: normalizedPlan,
                    subscriptionId: subscription.id,
                    // subscriptionStartDate: new Date(subscription.current_period_start * 1000),
                    status: subscription.status,
                },
                { new: true }
            );

            console.log("🟢 CARD UPDATED:", updatedCard);
        } else {
            console.log("❌ No cardId in metadata");
        }

        res.send("Subscription Success");

    } catch (error: any) {
        console.error("🔥 Billing success error:", error.message);
        res.status(500).send("Subscription processing failed");
    }
});
export default app;
