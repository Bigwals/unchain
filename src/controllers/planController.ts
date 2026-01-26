import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import dotenv from "dotenv";
import { ZodError } from "zod";
import { cancelUserPlan, saveUserPlan, updateUserPlan } from "../services/planService";
import mongoose from "mongoose";
import { stripe } from "../config/stripe";
import express from "express";

dotenv.config();

const app = express();

const PLANS: any = {
    active: process.env.REACH_ACTIVE,
    accelerator: process.env.REACH_ACCELERATOR,
};

export const purchasePlan = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { planType, email } = req.body;

        if (!PLANS[planType]) {
            return res.status(400).json({ error: "Invalid plan selected" });
        }

        const session = await stripe.checkout.sessions.create({
            mode: "subscription",

            line_items: [
                {
                    price: PLANS[planType],
                    quantity: 1,
                },
            ],

            customer_email: email,

            metadata: {
                userId,
                planType,
            },

            success_url:
                "https://reach.unchain3d.io/billing/success?session_id={CHECKOUT_SESSION_ID}",
            cancel_url: "https://reach.unchain3d.io/billing/cancel",
            // success_url:
            //     "http://localhost:8000/billing/success?session_id={CHECKOUT_SESSION_ID}",
            // cancel_url: "http://localhost:8000/billing/cancel",

            // success_url: "https://reach.unchain3d.io/success?session_id={CHECKOUT_SESSION_ID}",
            // cancel_url: "https://reach.unchain3d.io/cancel",
        });

        res.json({ url: session.url });

    } catch (error: any) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

// app.get('/billing/success', async (req: Request, res: Response) => {
//     try {
//         const session = await stripe.checkout.sessions.retrieve((req as any).query.session_id);
//         console.log(session);
//         res.send("Subscription Success")
//     } catch (error: any) {
//         if (error instanceof ZodError) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: error.issues.map(e => e.message)
//             });
//         }
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
//     }
// });

// app.get('/billing/cancel', async (req: Request, res: Response) => {
//     try {
//         res.redirect('/');
//     } catch (error: any) {
//         if (error instanceof ZodError) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: error.issues.map(e => e.message)
//             });
//         }
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
//     }
// });

// export const purchasePlan = async (req: Request, res: Response) => {
//     try {
//         const userId = (req as any).user.id;
//         const { name, email, phone, affiliateNumber, productPurchased, pricePaid, date } = req.body;

//         const plan = await saveUserPlan(userId, name, email, phone, affiliateNumber, productPurchased, pricePaid, date);
//         if (!plan)
//             return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong, while purchasing plan ", plan: plan });

//         return res.status(StatusCode.CREATED).json({ message: Messages.PLAN_PURCHASED, plan: plan });

//     } catch (error) {
//         if (error instanceof ZodError) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: error.issues.map(e => e.message)
//             });
//         }
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
//     }
// }

export const updatePlan = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        // const { productPurchased, pricePaid, date } = req.body;
        const { productPurchased } = req.body;

        // const plan = await updateUserPlan(userId, productPurchased, pricePaid, date);
        const plan = await updateUserPlan(userId, productPurchased);
        if (!plan)
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong, while updating plan ", plan: plan });

        return res.status(StatusCode.CREATED).json({ message: Messages.PLAN_UPDATED, plan: plan });

    } catch (error: any) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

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