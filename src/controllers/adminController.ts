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
import { error } from "console";
import mongoose from "mongoose";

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

// export const getAllUsersWithAffiliate = async (req: Request, res: Response) => {
//     try {
//         const users = await User.aggregate([
//             {
//                 $match: {
//                     affiliateNumber: { $ne: null } // users who are linked in system
//                 }
//             },
//             {
//                 $lookup: {
//                     from: "users",
//                     localField: "_id",
//                     foreignField: "affiliateNumber",
//                     as: "affiliates"
//                 }
//             },
//             // 2️⃣ Parent cards count
//             {
//                 $lookup: {
//                     from: "cards",
//                     localField: "_id",
//                     foreignField: "userId",
//                     as: "parentCards"
//                 }
//             },
//             {
//                 $addFields: {
//                     affiliateCount: { $size: "$affiliates" }
//                 }
//             },
//             {
//                 $match: {
//                     affiliateCount: { $gt: 0 }
//                 }
//             },

//             {
//                 $project: {
//                     firstName: 1,
//                     lastName: 1,
//                     affiliateCount: 1,
//                     parentCardCount: { $size: "$parentCards" },
//                     affiliateCardCount: { $size: "$affiliateCards" }
//                 }
//             }
//         ]);

//         return res.status(200).json({
//             success: true,
//             users
//         });

//     } catch (error: any) {
//         console.error(error);
//         res.status(500).json({
//             success: false,
//             message: error.message || "Server Error",
//         });
//     }
// }
// old
export const getAllUsersWithAffiliate = async (req: Request, res: Response) => {
    try {
        const users = await User.aggregate([
            // 1️⃣ Find affiliates (children)
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "affiliateNumber",
                    as: "affiliates"
                }
            },

            // 2️⃣ Keep only parents
            {
                $addFields: {
                    affiliateCount: { $size: "$affiliates" }
                }
            },
            {
                $match: {
                    affiliateCount: { $gt: 0 }
                }
            },

            // 3️⃣ Parent cards count
            {
                $lookup: {
                    from: "cards",
                    localField: "_id",
                    foreignField: "userId",
                    as: "parentCards"
                }
            },

            // 4️⃣ Affiliate cards count
            {
                $lookup: {
                    from: "cards",
                    let: { affiliateIds: "$affiliates._id" },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $in: ["$userId", "$$affiliateIds"]
                                }
                            }
                        }
                    ],
                    as: "affiliateCards"
                }
            },

            // 5️⃣ Final shape
            {
                $project: {
                    firstName: 1,
                    lastName: 1,
                    email: 1,
                    status: 1,
                    planAvailed: 1,
                    phoneNumber: 1,
                    // affiliateCount: 1,
                    CardCount: { $size: "$parentCards" },
                    // affiliateCardCount: { $size: "$affiliateCards" }
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            users
        });

    } catch (error: any) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message || "Server Error"
        });
    }
};
// old
// export const getAllAffiliateMembers = async (req: Request, res: Response) => {
//     try {
//         // const affiliates = await User.find({
//         //     affiliateNumber: req.query.userId
//         // })
//         //     .select("firstName lastName email planAvailed createdAt")
//         //     .populate("cards");

//         const affiliates = await User.aggregate([
//             {
//                 $match: {
//                     affiliateNumber: new mongoose.Types.ObjectId(req.query.userId as string)
//                 }
//             },
//             {
//                 $lookup: {
//                     from: "cards",
//                     let: { userId: "$_id" },
//                     pipeline: [
//                         {
//                             $match: {
//                                 $expr: { $eq: ["$userId", "$$userId"] }
//                             }
//                         },
//                         {
//                             $count: "count"
//                         }
//                     ],
//                     as: "cardStats"
//                 }
//             },
//             {
//                 $addFields: {
//                     cardCount: {
//                         $ifNull: [{ $arrayElemAt: ["$cardStats.count", 0] }, 0]
//                     }
//                 }
//             },
//             {
//                 $project: {
//                     cardStats: 0
//                 }
//             }
//         ]);

//         return res.json({
//             success: true,
//             count: affiliates.length,
//             affiliates
//         });

//     } catch (error: any) {
//         console.error(error);
//         res.status(500).json({
//             success: false,
//             message: error.message || "Server Error",
//         });
//     }
// }

// new

// import mongoose from "mongoose";

export const getAllAffiliateMembers = async (req: Request, res: Response) => {
    try {
        const parentId = req.query.userId;

        // 1️⃣ Parent user
        const parent = await User.findById(parentId)
            .select("firstName lastName email planAvailed");

        if (!parent) {
            return res.status(404).json({
                success: false,
                message: "Parent user not found"
            });
        }

        // 2️⃣ Affiliates with card count
        // const affiliates = await User.aggregate([
        //     {
        //         $match: {
        //             affiliateNumber: parentId
        //         }
        //     },
        //     {
        //         $lookup: {
        //             from: "cards",
        //             let: { userId: "$_id" },
        //             pipeline: [
        //                 {
        //                     $match: {
        //                         $expr: { $eq: ["$userId", "$$userId"] }
        //                     }
        //                 },
        //                 { $count: "count" }
        //             ],
        //             as: "cardStats"
        //         }
        //     },
        //     {
        //         $addFields: {
        //             cardCount: {
        //                 $ifNull: [{ $arrayElemAt: ["$cardStats.count", 0] }, 0]
        //             }
        //         }
        //     },
        //     {
        //         $project: {
        //             firstName: 1,
        //             lastName: 1,
        //             email: 1,
        //             planAvailed: 1,
        //             createdAt: 1,
        //             cardStats: 0
        //         }
        //     }
        // ]);

        const affiliates = await User.aggregate([
            {
                $match: {
                    affiliateNumber: new mongoose.Types.ObjectId(req.query.userId as string)
                }
            },
            {
                $lookup: {
                    from: "cards",
                    let: { userId: "$_id" },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$userId", "$$userId"] }
                            }
                        },
                        {
                            $count: "count"
                        }
                    ],
                    as: "cardStats"
                }
            },
            {
                $addFields: {
                    cardCount: {
                        $ifNull: [{ $arrayElemAt: ["$cardStats.count", 0] }, 0]
                    }
                }
            },
            {
                $project: {
                    cardStats: 0
                }
            }
        ]);

        return res.json({
            success: true,
            parent: {
                ...parent.toObject(),   // or parent if already plain object
                affiliates
            },
            count: affiliates.length,
            // affiliates,

        });

        return res.status(200).json({
            success: true,
            parent,
            count: affiliates.length,
            affiliates
        });

    } catch (error: any) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message || "Server Error"
        });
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

    } catch (error: any) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: error.message || "Server Error",
        });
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
