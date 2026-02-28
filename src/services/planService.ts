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

    await User.findByIdAndUpdate(
        { userId },
        { $set: { planAvailed: productPurchased } },
        { new: true }
    );

    if (plan)
        return await plan.save();

}

export const updateUserPlan = async (
    userId: mongoose.Types.ObjectId | string,
    productPurchased: string,
    // pricePaid: string,
    // date: string,
) => {
    // Update Plan
    // const updatedPlan = await Plan.findOneAndUpdate(
    //     { userId },
    //     {
    //         $set: { productPurchased, pricePaid, date },
    //     },
    //     { new: true }
    // );

    // if (!updatedPlan) {
    //     throw new Error("Plan not found for this user");
    // }

    // Update User's planAvailed field
    const updatedPlan = await User.findByIdAndUpdate(
        userId, // pass the ID directly
        { $set: { planAvailed: productPurchased } },
        { new: true }
    );

    return updatedPlan;
};

export const cancelUserPlan = async (
    userId: mongoose.Types.ObjectId | string,
    // date: string,
) => {
    // Update the Plan document to "forever free"
    // const cancelledPlan = await Plan.findOneAndUpdate(
    //     { userId },
    //     {
    //         $set: {
    //             productPurchased: "forever free",
    //             pricePaid: "$0",
    //             date,
    //         },
    //     },
    //     { new: true }
    // );

    // if (!cancelledPlan) {
    //     throw new Error("Plan not found for this user");
    // }

    // Update the User's planAvailed field to "forever free"
    const cancelledPlan = await User.findByIdAndUpdate(
        userId, // pass the ID directly
        { $set: { planAvailed: "forever free" } },
        { new: true }
    );

    return cancelledPlan;
};
