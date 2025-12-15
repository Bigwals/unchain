import { Request, Response } from "express"
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { userCards } from "../queries";
import {
    createCardInfo, getCardDetailsById, findCardById,
    getFreeCardDetailsById
} from "../services/cardService";
import { UploadMedia } from "../models/uploadMediaModel";
import { SocialMedia } from "../models/socialMediaModel";
import { Testimonial } from "../models/testimonialModel";
import { Gallery } from "../models/galleryModel";
import { CardInfo } from "../models/cardInfoModel";
import { AboutSection } from "../models/aboutSectionModel";
import { Accordion } from "../models/accordianMode";
import { Job } from "../models/jobModel";
import { Review } from "../models/reviewModel";
import { MediaIcon } from "../models/mediaIconModel";
import { verifyToken } from "../utils/jwt";
import { User } from "../models/userModel";
import { Seo } from "../models/seoModel";

// Admin
export const getAllUsersCards = async (req: Request, res: Response) => {
    try {
        // Fetch users with selected fields
        const cards = await CardInfo.find()
            .select("cardName createdAt status type")
            .populate({
                path: "userId",
                select: "firstName lastName planAvailed"
            })
            .populate({
                path: "seoData",
                select: "seoJson",
            });

        // For each user, count their cards
        return res.status(200).json({
            success: true,
            cards,
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};

export const getUserSingleCard = async (req: Request, res: Response) => {
    try {

        const userId = (req as any).params.id;
        // Fetch users with selected fields
        const cards = await CardInfo.find({ userId: userId })
            .select("cardName createdAt status type")
            .populate({ path: "userId", select: "firstName lastName planAvailed" })
            .populate({
                path: "seoData",
                select: "seoJson",
            });

        // For each user, count their cards
        return res.status(200).json({
            success: true,
            cards,
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};

// Users
export const getAllUsers = async (req: Request, res: Response) => {
    try {
        // Fetch users with selected fields
        const users = await User.find()
            .select("firstName lastName email phoneNumber planAvailed status isActive createdAt");

        // For each user, count their cards
        const usersWithCardCount = await Promise.all(
            users.map(async (user) => {
                const cardCount = await CardInfo.countDocuments({ userId: user._id });

                return {
                    ...user.toObject(),
                    totalCards: cardCount,
                };
            })
        );

        const totalUsers = await User.countDocuments();

        return res.status(200).json({
            success: true,
            users: usersWithCardCount,
            totalUsers,
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};

export const getAllUsersCount = async (req: Request, res: Response) => {
    try {
        // Total users
        const usersCount = await User.countDocuments();

        // Free users
        const freeUsersCount = await User.countDocuments({ planAvailed: "Free" });

        // Premium users (Active OR Accelerator)
        const premiumUsersCount = await User.countDocuments({
            planAvailed: { $in: ["Active", "Accelerator"] }
        });

        return res.status(200).json({
            success: true,
            usersCount,
            freeUsersCount,
            premiumUsersCount,
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Server error" });
    }
};

interface UpdateSeoRequest extends Request {
    params: {
        cardId: string;
    };
    body: {
        seoJson: any;
    };
}

export const updateCardSeo = async (req: UpdateSeoRequest, res: Response) => {
    try {
        const { cardId } = req.params;
        const { seoJson } = req.body;

        if (!seoJson) {
            return res.status(400).json({
                success: false,
                message: "seoJson is required",
            });
        }

        const seo = await Seo.findOneAndUpdate(
            { cardId },
            { seoJson },
            {
                new: true,
                upsert: true, // ✅ create if not exists
                runValidators: true,
            }
        );

        res.status(200).json({
            success: true,
            message: "SEO updated successfully",
            seo,
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: error.message || "Something went wrong",
        });
    }
};
