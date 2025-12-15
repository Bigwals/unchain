// queries/index.ts
import { CardInfo } from "../models/cardInfoModel";
import { ObjectId } from "mongoose";

export const userCards = async (userId: ObjectId) => {
    const cards = await CardInfo.find({ userId })
        .populate("socialMedia")
        .populate("testimonials")
        .populate("gallery")
        .populate("accordion")
        .populate("jobs")
        .populate("aboutSections")
        .populate("reviews")
        .populate("mediaicons")
        .populate("uploadMedia")
        .populate("seoData")
        .lean();

    return cards;
};

