// // app.ts

// import express from "express";
// import cors from "cors";
// import morgan from "morgan";
// import shareRoutes from "./routes/shareRoutes"; // contains your public route
// import path from "path";
// import routes from "./routes"
// import bodyParser from "body-parser";

// const app = express();
// app.use(
//   "/api/v1/stripe/webhook",
//   bodyParser.raw({ type: "application/json" }),
//   require("./routes/stripeWebhookRoutes").default
// );
// // app.use("/api/v1", stripeWebhookRoutes);
// // ✅ Increase upload size limit
// app.use(express.json({ limit: "50mb" }));
// app.use(express.urlencoded({ limit: "50mb", extended: true }));
// app.use(bodyParser.json({ limit: "50mb" }));
// app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));

// app.use(cors());
// app.use(morgan("dev"));

// // app.use("/uploads", express.static("uploads"));
// // app.use("/uploads", express.static(path.join(__dirname, "../uploads"))); // old
// // ✅ Serve the same folder you used in uploads.ts
// app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

// app.get("/", (req, res) => {
//     res.send("Welcome to Unchain3D Backend");
// });
// // ✅ Only this one route is public
// app.use("/", shareRoutes);
// app.use("/api/v1", routes)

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
import { now } from "mongoose";

const app = express();

// Mount Stripe webhook **first**, raw body is handled in the route
app.use("/api/v1/stripe", stripeWebhookRoutes);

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
// app.get('/billing/success', async (req, res) => {
//     try {
//         const session = await stripe.checkout.sessions.retrieve((req as any).query.session_id);
//         console.log(session);
//         res.send("Subscription Success")
//     } catch (error: any) {
//         // // if (error instanceof ZodError) {
//         // //     return res.status(StatusCode.BAD_REQUEST).json({
//         // //         message: error.issues.map(e => e.message)
//         // //     });
//         // // }
//         // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
//     }
// });

app.get("/billing/success", async (req, res) => {
    try {
        const sessionId = req.query.session_id as string;

        if (!sessionId) {
            return res.status(400).send("Missing session_id");
        }

        // 1️⃣ Get Checkout Session
        const session = await stripe.checkout.sessions.retrieve(sessionId);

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

            currentPeriodStart: now(),
            currentPeriodEnd: now(),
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
    } catch (error: any) {
        console.error("Billing success error:", error.message);
        res.status(500).send("Subscription processing failed");
    }
});

export default app;
