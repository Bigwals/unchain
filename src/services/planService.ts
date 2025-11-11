import { Schema } from "inspector/promises";
import { Plan } from "../models/planModel";
import mongoose from "mongoose";
import { User } from "../models/userModel";

export const saveUserPlan = async (
    userId: mongoose.Types.ObjectId,
    name: string,
    email: string,
    phone: string,
    affiliateNumber: string,
    productPurchased: string,
    pricePaid: string,
    date: string,
) => {
    const plan = new Plan({
        userId,
        name,
        email,
        phone,
        affiliateNumber,
        productPurchased,
        pricePaid,
        date
    });
    if (plan)
        return await plan.save();
    
    await User.findByIdAndUpdate(
        { id: userId },
        { $set: { planAvailed: productPurchased } },
        { new: true }
    );
}

export const updateUserPlan = async (
    userId: mongoose.Types.ObjectId,
    productPurchased: string,
    pricePaid: string,
    date: string,
) => {
    const updatedPlan = await Plan.findOneAndUpdate({ userId }, {
        $set: {
            productPurchased,
            pricePaid,
            date,
        },
    },
        { new: true },
    );
    if (updatedPlan)
        return updatedPlan

    await User.findByIdAndUpdate(
        { id: userId },
        { $set: { planAvailed: productPurchased } },
        { new: true }
    );
}

export const cancelUserPlan = async (
    userId: mongoose.Types.ObjectId,
    // productPurchased: string,
    // pricePaid: string,
    date: string,
) => {
    const cancelledPlan = await Plan.findOneAndUpdate({ userId }, {
        $set: {
            productPurchased: "Free",
            pricePaid: "$0",
            date,
        },
    },
        { new: true },
    );
    if (cancelledPlan)
        return cancelledPlan

    await User.findByIdAndUpdate(
        { id: userId },
        { $set: { planAvailed: "Free" } },
        { new: true }
    );
}