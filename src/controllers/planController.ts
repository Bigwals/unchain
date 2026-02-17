import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import dotenv from "dotenv";
import { ZodError } from "zod";
import { cancelUserPlan, saveUserPlan, updateUserPlan } from "../services/planService";
import { stripe } from "../config/stripe";
import Stripe from "stripe";
import { Plan } from "../models/planModel";
import { CardInfo } from "../models/cardInfoModel";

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

// export const purchasePlan = async (req: Request, res: Response) => {
//     try {
//         // const userId = (req as any).user.id;
//         // const { email } = req.body;
//         const { userId, cardId, planType, email, phone } = req.body;

//         console.log(phone);
//         if (!PLANS[planType]) {
//             return res.status(400).json({ error: "Invalid plan selected" });
//         }

//         if (!email) {
//             return res.status(400).json({ error: "Email is required" });
//         }

//         /* =========================
//            Parse & Validate Add-ons
//         ========================= */

//         const rawAddons: unknown = req.body.addons;

//         const addons: AddonKey[] = Array.isArray(rawAddons)
//             ? rawAddons.filter(
//                 (addon): addon is AddonKey => addon in ADDON_PRICES
//             )
//             : [];

//         // Remove duplicates
//         const uniqueAddons = [...new Set(addons)];

//         /* =========================
//            Line Items
//         ========================= */

//         const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
//             {
//                 // price: BASE_PRICE_ID,
//                 price: PLANS[planType],
//                 quantity: 1,
//             },
//         ];

//         for (const addon of uniqueAddons) {
//             lineItems.push({
//                 price: ADDON_PRICES[addon],
//                 quantity: 1,
//             });
//         }

//         /* =========================
//            Stripe Checkout
//         ========================= */

//         const session = await stripe.checkout.sessions.create({
//             mode: "subscription",
//             line_items: lineItems,
//             customer_email: email,

//             metadata: {
//                 userId: String(userId),
//                 cardId: String(cardId),
//                 phone: phone,
//                 basePlan: planType,
//                 addons: JSON.stringify(uniqueAddons),
//             },

//             subscription_data: {
//                 metadata: {
//                     userId: String(userId),
//                     cardId: String(cardId),
//                     phone: phone,
//                     basePlan: planType,
//                     addons: JSON.stringify(uniqueAddons),
//                 },
//             },

//             success_url:
//                 "https://reach.unchain3d.io/billing/success?session_id={CHECKOUT_SESSION_ID}",
//             cancel_url:
//                 "https://reach.unchain3d.io/billing/cancel",
//         });
//         console.log("Session", session);

//         return res.json({ url: session.url, sessionId: session.id });

//     } catch (error: any) {
//         console.error("Stripe checkout error:", error);

//         return res.status(500).json({
//             message: "Failed to create checkout session",
//             error: error.message,
//         });
//     }
// };
export const purchasePlan = async (req: Request, res: Response) => {
    try {
        const { userId, cardId, planType, email, phone } = req.body;

        if (!PLANS[planType]) {
            return res.status(400).json({ error: "Invalid plan selected" });
        }

        if (!email) {
            return res.status(400).json({ error: "Email is required" });
        }

        const rawAddons: unknown = req.body.addons;
        const addons: AddonKey[] = Array.isArray(rawAddons)
            ? rawAddons.filter((addon): addon is AddonKey => addon in ADDON_PRICES)
            : [];
        const uniqueAddons = [...new Set(addons)];

        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
            { price: PLANS[planType], quantity: 1 },
        ];
        for (const addon of uniqueAddons) {
            lineItems.push({ price: ADDON_PRICES[addon], quantity: 1 });
        }

        /* =========================
           Update Card Plan in DB
        ========================= */
        await CardInfo.findByIdAndUpdate(cardId, {
            type: planType,
            status: "active",
            addons: uniqueAddons,
        });
        

        /* =========================
           Stripe Checkout
        ========================= */
        const session = await stripe.checkout.sessions.create({
            mode: "subscription",
            line_items: lineItems,
            customer_email: email,
            metadata: { userId, cardId, phone, basePlan: planType, addons: JSON.stringify(uniqueAddons) },
            subscription_data: { metadata: { userId, cardId, phone, basePlan: planType, addons: JSON.stringify(uniqueAddons) } },
            success_url: "https://reach.unchain3d.io/billing/success?session_id={CHECKOUT_SESSION_ID}",
            cancel_url: "https://reach.unchain3d.io/billing/cancel",
        });

        return res.json({ url: session.url, sessionId: session.id });

    } catch (error: any) {
        console.error("Stripe checkout error:", error);
        return res.status(500).json({ message: "Failed to create checkout session", error: error.message });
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

export const changeCard = async (
    req: Request,
    res: Response
) => {
    try {
        const { customerId } = req.body;

        if (!customerId) {
            return res.status(400).json({ message: "customerId is required" });
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: "https://reach.unchain3d.io/billing",
        });

        return res.json({ url: session.url });
    } catch (error: any) {
        console.error("Billing portal error:", error);
        return res.status(500).json({
            message: "Failed to open billing portal",
            error: error.message,
        });
    }
};
// old
// export const updatePlan = async (req: Request, res: Response) => {
//     try {
//         const { subscriptionId, userId, planType, addons } = req.body;

//         // 1️⃣ Validate plan
//         if (!PLANS[planType]) {
//             return res.status(400).json({ error: "Invalid plan selected" });
//         }

//         // 2️⃣ Parse & validate addons (same logic as purchase)
//         const rawAddons: unknown = addons;

//         const validAddons: AddonKey[] = Array.isArray(rawAddons)
//             ? rawAddons.filter(
//                 (addon): addon is AddonKey => addon in ADDON_PRICES
//             )
//             : [];

//         const uniqueAddons = [...new Set(validAddons)];

//         // 3️⃣ Retrieve existing subscription
//         const subscription = await stripe.subscriptions.retrieve(subscriptionId);

//         // 4️⃣ Build subscription items
//         const items: Stripe.SubscriptionUpdateParams.Item[] = [];

//         // Base plan item (replace existing one)
//         const baseItem = subscription.items.data.find(
//             item => item.price.id !== undefined
//         );

//         if (!baseItem) {
//             return res.status(400).json({ error: "Base plan not found in subscription" });
//         }

//         items.push({
//             id: baseItem.id,          // REQUIRED for update
//             price: PLANS[planType],   // NEW base plan price
//         });

//         // 5️⃣ Add / update addons
//         for (const addon of uniqueAddons) {
//             items.push({
//                 price: ADDON_PRICES[addon],
//                 quantity: 1,
//             });
//         }

//         // 6️⃣ Update subscription in Stripe
//         await stripe.subscriptions.update(subscriptionId, {
//             items,
//             proration_behavior: "create_prorations",
//             metadata: {
//                 userId: String(userId),
//                 basePlan: planType,
//                 addons: JSON.stringify(uniqueAddons),
//             },
//         });

//         return res.status(200).json({
//             message: "Plan update initiated successfully",
//         });

//     } catch (error: any) {
//         console.error("Plan update failed:", error);

//         return res.status(500).json({
//             message: "Failed to update plan",
//             error: error.message,
//         });
//     }
// };

// new 1
// export const updatePlan = async (req: Request, res: Response) => {
//     try {
//         const { subscriptionId, userId, planType, addons } = req.body;

//         /* --------------------------------------------------
//            1️⃣ Validate plan
//         -------------------------------------------------- */
//         if (!PLANS[planType]) {
//             return res.status(400).json({ error: "Invalid plan selected" });
//         }

//         /* --------------------------------------------------
//            2️⃣ Validate & normalize addons
//         -------------------------------------------------- */

//         type AddonKey = keyof typeof ADDON_PRICES;

//         const validAddons: AddonKey[] = Array.isArray(addons)
//             ? [...new Set(
//                 addons.filter(
//                     (addon): addon is AddonKey => addon in ADDON_PRICES
//                 )
//             )]
//             : [];

//         const requestedAddonPriceIds = validAddons.map(
//             addon => ADDON_PRICES[addon]
//         );

//         /* --------------------------------------------------
//            3️⃣ Retrieve existing subscription
//         -------------------------------------------------- */
//         const subscription = await stripe.subscriptions.retrieve(subscriptionId);

//         const currentItems = subscription.items.data;

//         /* --------------------------------------------------
//            4️⃣ Identify base plan & addons
//         -------------------------------------------------- */
//         const currentBaseItem = currentItems.find(item =>
//             Object.values(PLANS).includes(item.price.id)
//         );

//         if (!currentBaseItem) {
//             return res.status(400).json({ error: "Base plan not found" });
//         }

//         const currentAddonItems = currentItems.filter(item =>
//             Object.values(ADDON_PRICES).includes(item.price.id)
//         );

//         /* --------------------------------------------------
//            5️⃣ Build final items array
//         -------------------------------------------------- */
//         const items: Stripe.SubscriptionUpdateParams.Item[] = [];

//         // 🔹 Update base plan
//         items.push({
//             id: currentBaseItem.id,
//             price: PLANS[planType],
//         });

//         // 🔹 Handle existing addons (keep or delete)
//         for (const item of currentAddonItems) {
//             if (requestedAddonPriceIds.includes(item.price.id)) {
//                 // keep addon
//                 items.push({
//                     id: item.id,
//                     price: item.price.id,
//                     quantity: 1,
//                 });
//             } else {
//                 // remove addon
//                 items.push({
//                     id: item.id,
//                     deleted: true,
//                 });
//             }
//         }

//         // 🔹 Add new addons
//         for (const priceId of requestedAddonPriceIds) {
//             const alreadyExists = currentAddonItems.some(
//                 item => item.price.id === priceId
//             );

//             if (!alreadyExists) {
//                 items.push({
//                     price: priceId,
//                     quantity: 1,
//                 });
//             }
//         }

//         /* --------------------------------------------------
//            6️⃣ Update subscription in Stripe
//         -------------------------------------------------- */
//         await stripe.subscriptions.update(subscriptionId, {
//             items,
//             proration_behavior: "create_prorations",
//             payment_behavior: "default_incomplete",
//             metadata: {
//                 userId: String(userId),
//                 basePlan: planType,
//                 addons: JSON.stringify(validAddons),
//             },
//         });

//         return res.status(200).json({
//             message: "Subscription updated successfully",
//         });

//     } catch (error: any) {
//         console.error("Subscription update failed:", error);

//         return res.status(500).json({
//             message: "Failed to update subscription",
//             error: error.message,
//         });
//     }
// };

// new 1
// export const updatePlan = async (req: Request, res: Response) => {
//     try {
//         const { subscriptionId, userId, planType, addons } = req.body;

//         // if (!PLANS[planType]) {
//         //     return res.status(400).json({ error: "Invalid plan selected" });
//         // }

//         const validAddons: AddonKey[] = Array.isArray(addons)
//             ? addons.filter(
//                 (addon): addon is AddonKey => addon in ADDON_PRICES
//             )
//             : [];

//         const uniqueAddons = [...new Set(validAddons)];
//         const requestedAddonPriceIds = uniqueAddons.map(
//             addon => ADDON_PRICES[addon]
//         );

//         const subscription = await stripe.subscriptions.retrieve(subscriptionId);

//         console.log("Subscription ==>>", subscription.items.data);
        
//         const items: Stripe.SubscriptionUpdateParams.Item[] = [];
        
        
//         /* 1️⃣ BASE PLAN */
//         const baseItem = subscription.items.data.find(item =>
//             Object.values(PLANS).includes(item.price.id)
//         );

//         if (!baseItem) {
//             return res.status(400).json({ error: "Base plan item not found" });
//         }

//         items.push({
//             id: baseItem.id,
//             price: PLANS[planType],
//         });
        
//         console.log("items ==>>", items);
//         /* 2️⃣ REMOVE OLD ADDONS */
//         for (const item of subscription.items.data) {
//             const isAddon = Object.values(ADDON_PRICES).includes(item.price.id);
//             const stillNeeded = requestedAddonPriceIds.includes(item.price.id);

//             if (isAddon && !stillNeeded) {
//                 items.push({
//                     id: item.id,
//                     deleted: true,
//                 });
//             }
//         }

//         /* 3️⃣ ADD NEW ADDONS */
//         for (const priceId of requestedAddonPriceIds) {
//             const alreadyExists = subscription.items.data.some(
//                 item => item.price.id === priceId
//             );

//             if (!alreadyExists) {
//                 items.push({
//                     price: priceId,
//                     quantity: 1,
//                 });
//             }
//         }

//         /* 4️⃣ UPDATE SUBSCRIPTION */
//         await stripe.subscriptions.update(subscriptionId, {
//             items,
//             proration_behavior: "create_prorations",
//             metadata: {
//                 userId: String(userId),
//                 basePlan: planType,
//                 addons: JSON.stringify(uniqueAddons),
//             },
//         });

//         return res.status(200).json({
//             message: "Subscription updated successfully",
//         });

//     } catch (error: any) {
//         console.error("Failed to update subscription:", error);

//         return res.status(500).json({
//             message: "Failed to update subscription",
//             error: error.message,
//         });
//     }
// };

// new 2
// export const updatePlan = async (req: Request, res: Response) => {
//     try {
//         const { subscriptionId, userId, planType, addons } = req.body;

//         /* =========================
//            Validate base plan
//         ========================= */
//         if (!PLANS[planType]) {
//             return res.status(400).json({ error: "Invalid planType" });
//         }

//         /* =========================
//            Validate addons
//         ========================= */
//         const validAddons: AddonKey[] = Array.isArray(addons)
//             ? addons.filter(
//                 (addon): addon is AddonKey => addon in ADDON_PRICES
//             )
//             : [];

//         const requestedAddonPriceIds = new Set(
//             validAddons.map(a => ADDON_PRICES[a])
//         );

//         /* =========================
//            Retrieve subscription
//         ========================= */
//         const subscription = await stripe.subscriptions.retrieve(subscriptionId);

//         /* =========================
//            Identify base plan item
//         ========================= */
//         const baseItem = subscription.items.data.find(
//             item =>
//                 item.price.id === PLANS.active ||
//                 item.price.id === PLANS.accelerator
//         );

//         if (!baseItem) {
//             return res.status(400).json({
//                 error: "Base plan item not found in subscription",
//             });
//         }

//         /* =========================
//            Existing addon items
//         ========================= */
//         const existingAddonItems = subscription.items.data.filter(
//             item => item.id !== baseItem.id
//         );

//         const existingAddonPriceIdToItem = new Map(
//             existingAddonItems.map(item => [item.price.id, item])
//         );

//         const items: Stripe.SubscriptionUpdateParams.Item[] = [];

//         /* =========================
//            1️⃣ Update base plan
//         ========================= */
//         items.push({
//             id: baseItem.id,
//             price: PLANS[planType],
//         });

//         /* =========================
//            2️⃣ Add new addons
//         ========================= */
//         for (const priceId of requestedAddonPriceIds) {
//             if (!existingAddonPriceIdToItem.has(priceId)) {
//                 items.push({
//                     price: priceId,
//                     quantity: 1,
//                 });
//             }
//         }

//         /* =========================
//            3️⃣ Remove deleted addons
//         ========================= */
//         for (const [priceId, item] of existingAddonPriceIdToItem.entries()) {
//             if (!requestedAddonPriceIds.has(priceId)) {
//                 items.push({
//                     id: item.id,
//                     deleted: true,
//                 });
//             }
//         }

//         /* =========================
//            Update subscription
//         ========================= */
//         await stripe.subscriptions.update(subscriptionId, {
//             items,
//             proration_behavior: "create_prorations",
//             metadata: {
//                 userId: String(userId),
//                 basePlan: planType,
//                 addons: JSON.stringify(validAddons),
//             },
//         });

//         return res.status(200).json({
//             message: "Subscription updated successfully",
//         });

//     } catch (error: any) {
//         console.error("Stripe update error:", error);

//         return res.status(500).json({
//             message: "Failed to update subscription",
//             error: error.message,
//         });
//     }
// };

// new 3

export const updatePlan = async (req: Request, res: Response) => {
    try {
        const { subscriptionId, userId, cardId, planType, addons } = req.body;

        /* =========================
           Validate base plan
        ========================= */
        if (!PLANS[planType]) {
            return res.status(400).json({ error: "Invalid planType" });
        }

        /* =========================
           Validate addons
        ========================= */
        const validAddons: AddonKey[] = Array.isArray(addons)
            ? addons.filter(
                (addon): addon is AddonKey => addon in ADDON_PRICES
            )
            : [];

        const requestedAddonPriceIds = new Set(
            validAddons.map(a => ADDON_PRICES[a])
        );

        /* =========================
           Retrieve subscription
        ========================= */
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);

        /* =========================
           Identify base plan item
        ========================= */
        const baseItem = subscription.items.data.find(
            item =>
                item.price.id === PLANS.active ||
                item.price.id === PLANS.accelerator
        );

        if (!baseItem) {
            return res.status(400).json({
                error: "Base plan item not found in subscription",
            });
        }

        /* =========================
           Existing addon items
        ========================= */
        const existingAddonItems = subscription.items.data.filter(
            item => item.id !== baseItem.id
        );

        const existingAddonPriceIdToItem = new Map(
            existingAddonItems.map(item => [item.price.id, item])
        );

        const items: Stripe.SubscriptionUpdateParams.Item[] = [];

        /* =========================
           1️⃣ Update base plan
        ========================= */
        items.push({
            id: baseItem.id,
            price: PLANS[planType],
        });

        /* =========================
           2️⃣ Add new addons
        ========================= */
        for (const priceId of requestedAddonPriceIds) {
            if (!existingAddonPriceIdToItem.has(priceId)) {
                items.push({
                    price: priceId,
                    quantity: 1,
                });
            }
        }

        /* =========================
           3️⃣ Remove deleted addons
        ========================= */
        for (const [priceId, item] of existingAddonPriceIdToItem.entries()) {
            if (!requestedAddonPriceIds.has(priceId)) {
                items.push({
                    id: item.id,
                    deleted: true,
                });
            }
        }

        /* =========================
           Update subscription in Stripe
        ========================= */
        await stripe.subscriptions.update(subscriptionId, {
            items,
            proration_behavior: "create_prorations",
            metadata: {
                userId: String(userId),
                basePlan: planType,
                addons: JSON.stringify(validAddons),
            },
        });

        /* =========================
           Update CardInfo in MongoDB
        ========================= */
        if (cardId) {
            await CardInfo.findByIdAndUpdate(cardId, {
                type: planType,
                addons: validAddons,
            });
        }

        return res.status(200).json({
            message: "Subscription and card updated successfully",
        });

    } catch (error: any) {
        console.error("Stripe update error:", error);

        return res.status(500).json({
            message: "Failed to update subscription",
            error: error.message,
        });
    }
};

export const cancelPlan = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { cardId } = req.body;

        const plan = await Plan.findOne({
        userId,
        cardId,
        status: "active"
        });

        // 1️⃣ Find the user's active plan
        // old const plan = await Plan.findOne({ userId, status: "active" });
        if (!plan) {
            return res.status(404).json({ message: "No active plan found" });
        }

        // 2️⃣ Cancel subscription at period end in Stripe
        await stripe.subscriptions.update(plan.subscriptionId as string, {
            cancel_at_period_end: true,
        });

        // 3️⃣ Update DB to mark as "will cancel" but keep access until period end
        await Plan.updateOne(
            { subscriptionId: plan.subscriptionId },
            {
                $set: {
                    status: "canceling",  // use a new status to indicate pending cancellation
                    cancelAt: plan.currentPeriodEnd, // store the end date for reference
                    updatedAt: new Date(),
                },
            }
        );

        return res.status(200).json({
            message: "Your plan will be canceled at the end of the current billing period",
            plan,
        });
    } catch (error: any) {
        console.error("Cancel plan error:", error);
        return res.status(500).json({ message: "Failed to cancel plan", error: error.message });
    }
};

export const fetchCard = async (req: Request, res: Response) => {
    try {

        const { paymentMethodId } = req.body;

        const paymentMethod = await stripe.paymentMethods.retrieve(
            paymentMethodId
        );

        const cardInfo = {
            brand: paymentMethod.card?.brand,
            last4: paymentMethod.card?.last4,
            expMonth: paymentMethod.card?.exp_month,
            expYear: paymentMethod.card?.exp_year,
        };

        return res.status(200).json({ cardInfo });

    } catch (error: any) {
        console.error("Billing portal error:", error);
        return res.status(500).json({
            message: "Failed to open billing portal",
            error: error.message,
        });
    }
}