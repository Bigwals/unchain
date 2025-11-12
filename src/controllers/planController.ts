import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import dotenv from "dotenv";
import { ZodError } from "zod";
import { cancelUserPlan, saveUserPlan, updateUserPlan } from "../services/planService";
import mongoose from "mongoose";

dotenv.config();

export const purchasePlan = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { name, email, phone, affiliateNumber, productPurchased, pricePaid, date } = req.body;

        const plan = await saveUserPlan(userId, name, email, phone, affiliateNumber, productPurchased, pricePaid, date);
        if (!plan)
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong, while purchasing plan ", plan: plan });

        return res.status(StatusCode.CREATED).json({ message: Messages.PLAN_PURCHASED, plan: plan });

    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}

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