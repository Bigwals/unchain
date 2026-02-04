import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import dotenv from "dotenv";
import { ZodError } from "zod";
import { cancelUserPlan, saveUserPlan, updateUserPlan } from "../services/planService";
import { stripe } from "../config/stripe";
import Stripe from "stripe";

dotenv.config();


/* =========================
   Base Price
========================= */

// const BASE_PRICE_ID = process.env.REACH_ACTIVE;
// if (!BASE_PRICE_ID) {
//     throw new Error("Missing env: REACH_ACTIVE");
// }

const PLANS: any = {
    active: process.env.REACH_ACTIVE,
    accelerator: process.env.REACH_ACCELERATOR,
};

/* =========================
   Add-on Prices
========================= */

const ADDON_PRICES = {
    active: process.env.REACH_ACTIVE!,
    social: process.env.REACH_ACTIVE_SOCIAL_MEDIA_MANAGEMENT!,
    google: process.env.REACH_ACTIVE_GOOGLE_BUSINESS_PROFILE_MANAGEMENT!,
    visitor: process.env.REACH_ACTIVE_ANONYMOUS_VISITOR_TRACKING!,
    reddit: process.env.REACH_ACTIVE_REDDIT_AND_QUORA_MANAGEMENT!,
    whiteglove_onetime: process.env.REACH_ACTIVE_WHITE_GLOVE_ONE_TIME!,
    whiteglove_monthly:
        process.env.REACH_ACTIVE_WHITE_GLOVE_MONTHLY_WITH_AI_VISIBILITY!,
    accelerator:
        process.env.REACH_ACCELERATOR!,
    reddit_accelerator: process.env.REACH_ACCELERATOR_REDDIT_AND_QUORA_MANAGEMENT!,
} as const;

type AddonKey = keyof typeof ADDON_PRICES;

// Validate add-on envs at startup
(Object.entries(ADDON_PRICES) as [AddonKey, string][])
    .forEach(([key, value]) => {
        if (!value) {
            throw new Error(`Missing env for addon: ${key}`);
        }
    });

/* =========================
   Controller
========================= */

export const purchasePlan = async (req: Request, res: Response) => {
    try {
        // const userId = (req as any).user.id;
        // const { email } = req.body;
        const { userId, planType, email, phone } = req.body;

        console.log(phone);
        if (!PLANS[planType]) {
            return res.status(400).json({ error: "Invalid plan selected" });
        }

        if (!email) {
            return res.status(400).json({ error: "Email is required" });
        }

        /* =========================
           Parse & Validate Add-ons
        ========================= */

        const rawAddons: unknown = req.body.addons;

        const addons: AddonKey[] = Array.isArray(rawAddons)
            ? rawAddons.filter(
                (addon): addon is AddonKey => addon in ADDON_PRICES
            )
            : [];

        // Remove duplicates
        const uniqueAddons = [...new Set(addons)];

        /* =========================
           Line Items
        ========================= */

        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
            {
                // price: BASE_PRICE_ID,
                price: PLANS[planType],
                quantity: 1,
            },
        ];

        for (const addon of uniqueAddons) {
            lineItems.push({
                price: ADDON_PRICES[addon],
                quantity: 1,
            });
        }

        /* =========================
           Stripe Checkout
        ========================= */

        const session = await stripe.checkout.sessions.create({
            mode: "subscription",
            line_items: lineItems,
            customer_email: email,

            // metadata: {
            //     userId: String(userId),
            //     phone: phoneNo,
            //     basePlan: planType,
            //     addons: JSON.stringify(uniqueAddons),
            // },

            metadata: {
                userId: String(userId),
                phone: phone,
                basePlan: planType,
                addons: JSON.stringify(uniqueAddons),
            },

            subscription_data: {
                metadata: {
                    userId: String(userId),
                    phone: phone,
                    basePlan: planType,
                    addons: JSON.stringify(uniqueAddons),
                },
            },

            success_url:
                "https://reach.unchain3d.io/billing/success?session_id={CHECKOUT_SESSION_ID}",
            cancel_url:
                "https://reach.unchain3d.io/billing/cancel",
        });
        console.log("Session", session);

        return res.json({ url: session.url, sessionId: session.id });

    } catch (error: any) {
        console.error("Stripe checkout error:", error);

        return res.status(500).json({
            message: "Failed to create checkout session",
            error: error.message,
        });
    }
};

// const PLANS: any = {
//     active: process.env.REACH_ACTIVE,
//     accelerator: process.env.REACH_ACCELERATOR,
// };

// export const purchasePlan = async (req: Request, res: Response) => {
//     try {
//         const userId = (req as any).user.id;
//         const { planType, email } = req.body;

//         if (!PLANS[planType]) {
//             return res.status(400).json({ error: "Invalid plan selected" });
//         }

//         const session = await stripe.checkout.sessions.create({
//             mode: "subscription",

//             line_items: [
//                 {
//                     price: PLANS[planType],
//                     quantity: 1,
//                 },
//             ],

//             customer_email: email,

//             metadata: {
//                 userId,
//                 planType,
//             },

//             success_url:
//                 "https://reach.unchain3d.io/billing/success?session_id={CHECKOUT_SESSION_ID}",
//             cancel_url: "https://reach.unchain3d.io/billing/cancel",
//             // success_url:
//             //     "http://localhost:8000/billing/success?session_id={CHECKOUT_SESSION_ID}",
//             // cancel_url: "http://localhost:8000/billing/cancel",

//             // success_url: "https://reach.unchain3d.io/success?session_id={CHECKOUT_SESSION_ID}",
//             // cancel_url: "https://reach.unchain3d.io/cancel",
//         });

//         res.json({ url: session.url });

//     } catch (error: any) {
//         if (error instanceof ZodError) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: error.issues.map(e => e.message)
//             });
//         }
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
//     }
// }

export const updatePlan = async (req: Request, res: Response) => {
    try {
        const { subscriptionId, userId, planType, addons } = req.body;

        // 1️⃣ Validate plan
        if (!PLANS[planType]) {
            return res.status(400).json({ error: "Invalid plan selected" });
        }

        // 2️⃣ Parse & validate addons (same logic as purchase)
        const rawAddons: unknown = addons;

        const validAddons: AddonKey[] = Array.isArray(rawAddons)
            ? rawAddons.filter(
                (addon): addon is AddonKey => addon in ADDON_PRICES
            )
            : [];

        const uniqueAddons = [...new Set(validAddons)];

        // 3️⃣ Retrieve existing subscription
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);

        // 4️⃣ Build subscription items
        const items: Stripe.SubscriptionUpdateParams.Item[] = [];

        // Base plan item (replace existing one)
        const baseItem = subscription.items.data.find(
            item => item.price.id !== undefined
        );

        if (!baseItem) {
            return res.status(400).json({ error: "Base plan not found in subscription" });
        }

        items.push({
            id: baseItem.id,          // REQUIRED for update
            price: PLANS[planType],   // NEW base plan price
        });

        // 5️⃣ Add / update addons
        for (const addon of uniqueAddons) {
            items.push({
                price: ADDON_PRICES[addon],
                quantity: 1,
            });
        }

        // 6️⃣ Update subscription in Stripe
        await stripe.subscriptions.update(subscriptionId, {
            items,
            proration_behavior: "create_prorations",
            metadata: {
                userId: String(userId),
                basePlan: planType,
                addons: JSON.stringify(uniqueAddons),
            },
        });

        return res.status(200).json({
            message: "Plan update initiated successfully",
        });

    } catch (error: any) {
        console.error("Plan update failed:", error);

        return res.status(500).json({
            message: "Failed to update plan",
            error: error.message,
        });
    }
};

export const cancelPlan = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { date } = req.body;

        // const plan = await cancelUserPlan(userId, date);
        const plan = await cancelUserPlan(userId);
        // const plan = await updateUserPlan(userId, productPurchased, pricePaid, date);
        if (!plan)
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong, while cancelling plan ", plan: plan });

        return res.status(StatusCode.CREATED).json({ message: Messages.PLAN_CANCELLED, plan: plan });

    } catch (error: any) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}