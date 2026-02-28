import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { getPricingConfig, getStripePriceId, isPaidPlan, normalizePlanName } from "../constants/pricingConfig";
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

// Plan price IDs are sourced from pricingConfig to keep naming consistent.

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
// export const purchasePlan = async (req: Request, res: Response) => {
//     try {
//         const { userId, cardId, planType, email, phone } = req.body;

//         const normalizedPlan = normalizePlanName(planType);
//         if (!normalizedPlan) {
//             return res.status(400).json({ error: "Invalid plan selected" });
//         }

//         if (!email) {
//             return res.status(400).json({ error: "Email is required" });
//         }

//         const rawAddons: unknown = req.body.addons;
//         const addons: AddonKey[] = Array.isArray(rawAddons)
//             ? rawAddons.filter((addon): addon is AddonKey => addon in ADDON_PRICES)
//             : [];
//         const uniqueAddons = [...new Set(addons)];

//         // If the user selects the forever free plan, no Stripe session is required.
//         if (!isPaidPlan(normalizedPlan)) {
//             await CardInfo.findByIdAndUpdate(cardId, {
//                 type: normalizedPlan,
//                 planType: normalizedPlan,
//                 status: "active",
//                 addons: uniqueAddons,
//                 subscriptionStartDate: new Date(),
//                 subscriptionId: null,  // forever free plan has no subscription
//             });

//             return res.status(200).json({
//                 message: Messages.PLAN_UPDATED,
//                 planType: normalizedPlan,
//             });
//         }

//         const stripePriceId = getStripePriceId(normalizedPlan);
//         if (!stripePriceId) {
//             return res.status(500).json({ error: "Stripe price ID is missing for the selected plan" });
//         }

//         const card = await CardInfo.findById(cardId);
//         if (!card) {
//             return res.status(404).json({ error: "Card not found" });
//         }

//         const pricingConfig = getPricingConfig();
//         const shouldChargeSetupFee = !card.hasPaidSetupFee && pricingConfig[normalizedPlan].setupFee > 0;

//         const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
//             { price: stripePriceId, quantity: 1 },
//         ];
//         for (const addon of uniqueAddons) {
//             lineItems.push({ price: ADDON_PRICES[addon], quantity: 1 });
//         }

//         if (shouldChargeSetupFee) {
//             // One-time setup fee (charged only on the first paid plan per card)
//             lineItems.push({
//                 price_data: {
//                     currency: "usd",
//                     product_data: {
//                         name: `Setup Fee - ${normalizedPlan}`,
//                     },
//                     unit_amount: pricingConfig[normalizedPlan].setupFee * 100,
//                 },
//                 quantity: 1,
//             });
//         }

//         /* =========================
//            Update Card Plan in DB
//         ========================= */
//         await CardInfo.findByIdAndUpdate(cardId, {
//             type: normalizedPlan,
//             planType: normalizedPlan,
//             status: "active",
//             addons: uniqueAddons,
//         });
        

//         /* =========================
//            Stripe Checkout
//         ========================= */
//         const session = await stripe.checkout.sessions.create({
//             mode: "subscription",
//             line_items: lineItems,
//             customer_email: email,
//             metadata: {
//                 userId,
//                 cardId,
//                 phone,
//                 basePlan: normalizedPlan,
//                 addons: JSON.stringify(uniqueAddons),
//                 setupFeeCharged: String(shouldChargeSetupFee),
//             },
//             // Setup fee is added only on the first paid plan for a specific card.
//             subscription_data: {
//                 metadata: {
//                     userId,
//                     cardId,
//                     phone,
//                     basePlan: normalizedPlan,
//                     addons: JSON.stringify(uniqueAddons),
//                     setupFeeCharged: String(shouldChargeSetupFee),
//                 },
//             },
//             success_url: "https://test.unchain3d.io/billing/success?session_id={CHECKOUT_SESSION_ID}",
//             cancel_url: "https://test.unchain3d.io/billing/cancel",
//         });

//         return res.json({ url: session.url, sessionId: session.id });

//     } catch (error: any) {
//         console.error("Stripe checkout error:", error);
//         return res.status(500).json({ message: "Failed to create checkout session", error: error.message });
//     }
// };

export const purchasePlan = async (req: Request, res: Response) => {
    try {
        const { userId, cardId, planType, email, phone } = req.body;

        // Normalize plan
        const normalizedPlan = normalizePlanName(planType);
        if (!normalizedPlan) {
            return res.status(400).json({ error: "Invalid plan selected" });
        }

        if (!email) {
            return res.status(400).json({ error: "Email is required" });
        }

        // Parse addons
        const rawAddons: unknown = req.body.addons;
        const addons: AddonKey[] = Array.isArray(rawAddons)
            ? rawAddons.filter((addon): addon is AddonKey => addon in ADDON_PRICES)
            : [];
        const uniqueAddons = [...new Set(addons)];

        // forever free plan → update immediately
        if (!isPaidPlan(normalizedPlan)) {
            await CardInfo.findByIdAndUpdate(cardId, {
                type: normalizedPlan,
                planType: normalizedPlan,
                status: "active",
                addons: uniqueAddons,
                subscriptionStartDate: new Date(),
                subscriptionId: null,
            });

            return res.status(200).json({
                message: Messages.PLAN_UPDATED,
                planType: normalizedPlan,
            });
        }

        // Paid plan → create Stripe session only
        const stripePriceId = getStripePriceId(normalizedPlan);
        if (!stripePriceId) {
            return res.status(500).json({ error: "Stripe price ID is missing for the selected plan" });
        }

        const card = await CardInfo.findById(cardId);
        if (!card) {
            return res.status(404).json({ error: "Card not found" });
        }

        const pricingConfig = getPricingConfig();
        const shouldChargeSetupFee = !card.hasPaidSetupFee && pricingConfig[normalizedPlan].setupFee > 0;

        // Line items for Stripe session
        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
            { price: stripePriceId, quantity: 1 },
        ];
        for (const addon of uniqueAddons) {
            lineItems.push({ price: ADDON_PRICES[addon], quantity: 1 });
        }
        if (shouldChargeSetupFee) {
            lineItems.push({
                price_data: {
                    currency: "usd",
                    product_data: { name: `Setup Fee - ${normalizedPlan}` },
                    unit_amount: pricingConfig[normalizedPlan].setupFee * 100,
                },
                quantity: 1,
            });
        }

        // Create Stripe checkout session
        const session = await stripe.checkout.sessions.create({
            mode: "subscription",
            line_items: lineItems,
            customer_email: email,
            metadata: {
                userId,
                cardId,
                phone,
                basePlan: normalizedPlan,
                addons: JSON.stringify(uniqueAddons),
                setupFeeCharged: String(shouldChargeSetupFee),
            },
            subscription_data: {
                metadata: {
                    userId,
                    cardId,
                    phone,
                    basePlan: normalizedPlan,
                    addons: JSON.stringify(uniqueAddons),
                    setupFeeCharged: String(shouldChargeSetupFee),
                },
            },
            success_url: "http://localhost:8000/billing/success?session_id={CHECKOUT_SESSION_ID}",
            cancel_url: "http://localhost:8000/billing/cancel",
        });

        // ⚠️ No DB update here for paid plan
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
        const userId = (req as any).user.id;
        const { cardId, planType, addons, paymentMethodId } = req.body;

        /* =========================
           Fetch subscriptionId from card
        ========================= */
        const card = await CardInfo.findById(cardId);
        if (!card) {
            return res.status(404).json({ error: "Card not found" });
        }

        const subscriptionId = card.subscriptionId;
        if (!subscriptionId) {
            return res.status(400).json({ error: "This card does not have an active subscription" });
        }

        /* =========================
           Validate base plan
        ========================= */
        const normalizedPlan = normalizePlanName(planType);
        if (!normalizedPlan) {
            return res.status(400).json({ error: "Invalid planType" });
        }

        if (!isPaidPlan(normalizedPlan)) {
            return res.status(400).json({ error: "forever free plan cannot be updated via subscription" });
        }

        const stripePriceId = getStripePriceId(normalizedPlan);
        if (!stripePriceId) {
            return res.status(500).json({ error: "Stripe price ID is missing for the selected plan" });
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
           🔑 UPDATE PAYMENT METHOD (if provided)
        ========================= */
        if (paymentMethodId) {
            // 1️⃣ Attach payment method to customer
            await stripe.paymentMethods.attach(paymentMethodId, {
                customer: subscription.customer as string,
            });

            // 2️⃣ Set as default payment method for customer
            await stripe.customers.update(subscription.customer as string, {
                invoice_settings: {
                    default_payment_method: paymentMethodId,
                },
            });

            // 3️⃣ Set as default for this subscription
            await stripe.subscriptions.update(subscriptionId, {
                default_payment_method: paymentMethodId,
            });

            console.log(`✅ Payment method updated to: ${paymentMethodId}`);
        }

        /* =========================
           Identify base plan item
        ========================= */
        const growthPriceId = getStripePriceId("Growth");
        const proPriceId = getStripePriceId("Pro");

        const baseItem = subscription.items.data.find(
            item => item.price.id === growthPriceId || item.price.id === proPriceId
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
            price: stripePriceId,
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
            proration_behavior: "always_invoice", // ✅ Immediately charges with proration
            metadata: {
                userId: String(userId),
                ...(cardId ? { cardId: String(cardId) } : {}),
                basePlan: normalizedPlan,
                addons: JSON.stringify(validAddons),
            },
        });

        /* =========================
           Update CardInfo in MongoDB
        ========================= */
        if (cardId) {
            await CardInfo.findByIdAndUpdate(cardId, {
                type: normalizedPlan,
                planType: normalizedPlan,
                addons: validAddons,
            });
        }

        /* =========================
           Update Plan in MongoDB
        ========================= */
        await Plan.findOneAndUpdate(
            { subscriptionId },
            {
                planType: normalizedPlan,
                addons: validAddons,
                updatedAt: new Date(),
            }
        );

        return res.status(200).json({
            message: "Subscription and card updated successfully",
            planType: normalizedPlan,
            addons: validAddons,
        });

    } catch (error: any) {
        console.error("Stripe update error:", error);

        return res.status(500).json({
            message: "Failed to update subscription",
            error: error.message,
        });
    }
};

// export const cancelPlan = async (req: Request, res: Response) => {
//     try {
//         const userId = (req as any).user.id;
//         const { cardId } = req.body;

//         /* =========================
//            Fetch card and get subscriptionId
//         ========================= */
//         const card = await CardInfo.findById(cardId);
//         if (!card) {
//             return res.status(404).json({ message: "Card not found" });
//         }

//         const subscriptionId = card.subscriptionId;
//         if (!subscriptionId) {
//             return res.status(400).json({ message: "This card does not have an active subscription" });
//         }

//         // 2️⃣ Cancel subscription at period end in Stripe
//         await stripe.subscriptions.update(subscriptionId as string, {
//             cancel_at_period_end: true,
//         });

//         // 3️⃣ Update DB to mark plan as "will cancel"
//         const plan = await Plan.findOne({ subscriptionId, status: "active" });
//         if (plan) {
//             await Plan.updateOne(
//                 { subscriptionId },
//                 {
//                     $set: {
//                         status: "canceling",  // use a new status to indicate pending cancellation
//                         cancelAt: plan.currentPeriodEnd, // store the end date for reference
//                         updatedAt: new Date(),
//                     },
//                 }
//             );
//         }

//         return res.status(200).json({
//             message: "Your plan will be canceled at the end of the current billing period",
//         });
//     } catch (error: any) {
//         console.error("Cancel plan error:", error);
//         return res.status(500).json({ message: "Failed to cancel plan", error: error.message });
//     }
// };

export const cancelPlan = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { cardId } = req.body;

        // 1️⃣ Fetch card
        const card = await CardInfo.findById(cardId);
        if (!card) {
            return res.status(404).json({ message: "Card not found" });
        }

        const subscriptionId = card.subscriptionId;
        if (!subscriptionId) {
            return res.status(400).json({ message: "This card does not have an active subscription" });
        }

        // 2️⃣ Prevent double cancellation
        if (card.isCanceling) {
            return res.status(400).json({ message: "This plan is already set to cancel at the end of the period" });
        }

        // 3️⃣ Cancel subscription at period end in Stripe
        await stripe.subscriptions.update(subscriptionId, {
            cancel_at_period_end: true,
        });

        // 4️⃣ Update Plan in DB (old working logic)
        const plan = await Plan.findOne({ subscriptionId, status: "active" });
        if (plan) {
            await Plan.updateOne(
                { subscriptionId },
                {
                    $set: {
                        status: "canceling",
                        cancelAt: plan.currentPeriodEnd || new Date(),
                        updatedAt: new Date(),
                    },
                }
            );
        }

        // 5️⃣ Update card info with cancel flag
        await CardInfo.findByIdAndUpdate(cardId, {
            isCanceling: true,
            cancelAt: plan?.currentPeriodEnd || new Date(),
        });

        // 6️⃣ Respond
        return res.status(200).json({
            message: "Your plan will be canceled at the end of the current billing period",
            cancelAt: plan?.currentPeriodEnd || new Date(),
            isCanceling: true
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

/* =========================
   🔑 CREATE SETUP INTENT (for adding new card)
========================= */
export const createSetupIntent = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { cardId } = req.body;

        // Get existing subscription to find customer
        const card = await CardInfo.findById(cardId);
        if (!card || !card.subscriptionId) {
            return res.status(404).json({ error: "Card or subscription not found" });
        }

        const subscription = await stripe.subscriptions.retrieve(card.subscriptionId);
        const customerId = subscription.customer as string;

        // Create Setup Intent for future payments
        const setupIntent = await stripe.setupIntents.create({
            customer: customerId,
            payment_method_types: ['card'],
            metadata: {
                userId,
                cardId,
            },
        });

        return res.status(200).json({
            clientSecret: setupIntent.client_secret,
            setupIntentId: setupIntent.id,
        });

    } catch (error: any) {
        console.error("Setup intent error:", error);
        return res.status(500).json({
            message: "Failed to create setup intent",
            error: error.message,
        });
    }
};

/* =========================
   💳 GET ALL PAYMENT METHODS (list user's saved cards)
========================= */
export const getPaymentMethods = async (req: Request, res: Response) => {
    try {
        const { cardId } = req.query;

        const card = await CardInfo.findById(cardId);
        if (!card || !card.subscriptionId) {
            return res.status(404).json({ error: "Card or subscription not found" });
        }

        const subscription = await stripe.subscriptions.retrieve(card.subscriptionId);
        const customerId = subscription.customer as string;

        // Get all payment methods for this customer
        const paymentMethods = await stripe.paymentMethods.list({
            customer: customerId,
            type: 'card',
        });

        // Get current default payment method
        const customer = await stripe.customers.retrieve(customerId) as Stripe.Customer;
        const defaultPaymentMethodId = 
            typeof customer.invoice_settings?.default_payment_method === 'string'
                ? customer.invoice_settings.default_payment_method
                : customer.invoice_settings?.default_payment_method?.id || null;

        const cards = paymentMethods.data.map(pm => ({
            id: pm.id,
            brand: pm.card?.brand,
            last4: pm.card?.last4,
            expMonth: pm.card?.exp_month,
            expYear: pm.card?.exp_year,
            isDefault: pm.id === defaultPaymentMethodId,
        }));

        return res.status(200).json({ cards });

    } catch (error: any) {
        console.error("Get payment methods error:", error);
        return res.status(500).json({
            message: "Failed to fetch payment methods",
            error: error.message,
        });
    }
};

/* =========================
   🎯 PURCHASE WITH EXISTING PAYMENT METHOD
   (Direct subscription creation without checkout)
========================= */
export const purchaseWithPaymentMethod = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const {
            cardId,
            planType,
            addons = [],
            email,
            phone,
            paymentMethodId,
        } = req.body;

        /* =========================
           1️⃣ Validate Plan
           ========================= */
        const normalizedPlan = normalizePlanName(planType);
        if (!normalizedPlan) {
            return res.status(400).json({ error: "Invalid planType" });
        }

        if (!isPaidPlan(normalizedPlan)) {
            return res.status(400).json({ error: "Cannot use payment method for forever free plan" });
        }

        const stripePriceId = getStripePriceId(normalizedPlan);
        if (!stripePriceId) {
            return res.status(500).json({ error: "Stripe price ID missing for the selected plan" });
        }

        /* =========================
            Validate Addons
           ========================= */
        const validAddons: AddonKey[] = Array.isArray(addons)
            ? addons.filter((addon): addon is AddonKey => addon in ADDON_PRICES)
            : [];

        const uniqueAddons = [...new Set(validAddons)];

        /* =========================
            Validate Payment Method
           ========================= */
        if (!paymentMethodId) {
            return res.status(400).json({ error: "Payment method ID required" });
        }

        const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);
        const customerId = paymentMethod.customer as string;

        if (!customerId) {
            return res.status(400).json({ error: "Payment method not attached to customer" });
        }

        /* =========================
            Check Card & Setup Fee
           ========================= */
        const card = await CardInfo.findById(cardId);
        if (!card) {
            return res.status(404).json({ error: "Card not found" });
        }

        const pricingConfig = getPricingConfig();
        const shouldChargeSetupFee = !card.hasPaidSetupFee && pricingConfig[normalizedPlan].setupFee > 0;

        /* =========================
            Build Subscription Items
           ========================= */
        const items: Stripe.SubscriptionCreateParams.Item[] = [
            {
                price: stripePriceId,
            },
        ];

        // Add addons
        for (const addon of uniqueAddons) {
            items.push({
                price: ADDON_PRICES[addon],
            });
        }

        /* =========================
            Create Subscription 
           ========================= */
        const subscription = await stripe.subscriptions.create({
            customer: customerId,
            default_payment_method: paymentMethodId,
            items,
            metadata: {
                userId,
                cardId,
                planType: normalizedPlan,
                addons: JSON.stringify(uniqueAddons),
                setupFeeCharged: String(shouldChargeSetupFee),
            },
        });

        /* =========================
           6.5️⃣ Add Setup Fee (if needed) - as separate invoice item
        ========================= */
        if (shouldChargeSetupFee) {
            await stripe.invoiceItems.create({
                customer: customerId,
                amount: pricingConfig[normalizedPlan].setupFee * 100,
                currency: 'usd',
                description: `Setup Fee - ${normalizedPlan}`,
                subscription: subscription.id,
            });
            console.log(`✅ Setup fee added to subscription: ${subscription.id}`);
        }

        console.log(`✅ Subscription created: ${subscription.id} with payment method ${paymentMethodId}`);

        /* =========================
           7️⃣ Save to Database
        ========================= */
        const planData = {
            userId,
            cardId,
            planType: normalizedPlan,
            subscriptionId: subscription.id,
            customerId,
            status: subscription.status,
            addons: uniqueAddons,
            email,
            phone,
            pricePaid: (subscription.items.data[0].price.unit_amount! / 100).toString(),
            priceId: subscription.items.data[0].price.id,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(),
            latestInvoice: subscription.latest_invoice as string,
            currency: 'usd',
            paymentMethod: 'card',
            paymentMethodId: paymentMethodId,
            cancelAt: null,
            updatedAt: new Date(),
        };

        await Plan.create(planData);

        /* =========================
            Update CardInfo
           ========================= */
        const invoiceData = await stripe.invoices.retrieve(
            subscription.latest_invoice as string
        );
        const primaryLine = invoiceData.lines.data[0];
        const currentPeriodStart = new Date(primaryLine.period.start * 1000);
        const currentPeriodEnd = new Date(primaryLine.period.end * 1000);

        await CardInfo.findByIdAndUpdate(cardId, {
            planType: normalizedPlan,
            type: normalizedPlan,
            subscriptionId: subscription.id,
            addons: uniqueAddons,
            hasPaidSetupFee: shouldChargeSetupFee,
            subscriptionStartDate: currentPeriodStart,
            status: 'active',
        });

        console.log(`✅ CardInfo updated for card: ${cardId}`);

        /* =========================
           9️⃣ Update User
        ========================= */
        const { User } = require("../models/userModel");
        await User.findByIdAndUpdate(userId, {
            planAvailed: normalizedPlan,
            isPaymentSucceed: true,
        });

        console.log(`✅ User updated: ${userId}`);

        return res.status(200).json({
            message: "Subscription created successfully with existing payment method",
            subscriptionId: subscription.id,
            planType: normalizedPlan,
            addons: uniqueAddons,
            status: subscription.status,
            amount: subscription.items.data[0].price.unit_amount! / 100,
        });

    } catch (error: any) {
        console.error("Purchase with payment method error:", error);
        return res.status(500).json({
            message: "Failed to create subscription",
            error: error.message,
        });
    }
};