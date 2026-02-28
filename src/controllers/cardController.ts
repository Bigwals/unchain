// import { Request, Response } from "express"
// import fs from "fs";
// import path from "path";
// import jwt from "jsonwebtoken";
// import { StatusCode } from "../constants/statusCodes";
// import { Messages } from "../constants/responseMessages";
// import { userCards } from "../queries";
// import {
//     createCardInfo, getCardDetailsById, findCardById,
//     getforever freeCardDetailsById
// } from "../services/cardService";
// import { UploadMedia } from "../models/uploadMediaModel";
// import { SocialMedia } from "../models/socialMediaModel";
// import { Testimonial } from "../models/testimonialModel";
// import { Gallery } from "../models/galleryModel";
// import { CardInfo } from "../models/cardInfoModel";
// import { AboutSection } from "../models/aboutSectionModel";
// import { Accordion } from "../models/accordianMode";
// import { Job } from "../models/jobModel";
// import { Review } from "../models/reviewModel";
// import { MediaIcon } from "../models/mediaIconModel";
// import { verifyToken } from "../utils/jwt";
// import { User } from "../models/userModel";
// import { Plan } from "../models/planModel";

// export const createCard = async (req: Request, res: Response) => {
//     try {
//         const {
//             yourInformation,
//             clientServices,
//             styleAndColor,
//             seo,
//             aboutCompany,
//             aboutMe,
//             accordion,
//             gallery,
//             jobs,
//             testimonials,
//             review,
//             mediaIcon,
//             socialMedia,
//             uploadMedia
//         } = req.body;

//         const card = await CardInfo.create({
//             userId: (req as any)?.user?.id,
//             cardName: req.body.cardName,
//             status: req.body.status,
//             type: req.body.type,
//             yourInformation,
//             clientServices,
//             styleAndColor,
//             seo
//         });

//         // Save related models (link by cardId)
//         if (aboutCompany) await AboutSection.create({ ...aboutCompany, cardId: card._id });
//         if (aboutMe) await AboutSection.create({ ...aboutMe, cardId: card._id });
//         if (accordion) await Accordion.create({ ...accordion, cardId: card._id });
//         if (gallery) await Gallery.create({ ...gallery, cardId: card._id });
//         if (jobs) await Job.create({ ...jobs, cardId: card._id });
//         if (testimonials) await Testimonial.create({ ...testimonials, cardId: card._id });
//         if (review) await Review.create({ ...review, cardId: card._id });
//         if (mediaIcon) await MediaIcon.create({ ...mediaIcon, cardId: card._id });
//         if (socialMedia) await SocialMedia.create({ ...socialMedia, cardId: card._id });
//         // if (mediaIcon?.length) await MediaIcon.insertMany(mediaIcon.map((m: any) => ({ ...m, cardId: card._id })));
//         // if (socialMedia?.length) await SocialMedia.insertMany(socialMedia.map((s: any) => ({ ...s, cardId: card._id })));
//         if (uploadMedia) await UploadMedia.create({ ...uploadMedia, cardId: card._id });

//         res.status(201).json({ success: true, card });
//     } catch (err: any) {
//         res.status(500).json({ success: false, message: err.message });
//     }
// };

// interface UpdateCardRequest extends Request {
//     params: {
//         cardId: string;
//     };
//     body: {
//         yourInformation?: any;
//         clientServices?: any;
//         styleAndColor?: any;
//         seo?: any;
//         aboutCompany?: any;
//         aboutMe?: any;
//         accordion?: any;
//         gallery?: any;
//         jobs?: any;
//         testimonials?: any;
//         review?: any;
//         uploadMedia?: any;
//         mediaIcon?: any[];
//         socialMedia?: any[];
//         status?: string;
//         type?: string;
//         cardName?: string;
//     };
// }

// export const updateCard = async (req: UpdateCardRequest, res: Response) => {
//     try {
//         const { cardId } = req.params;
//         const {
//             yourInformation,
//             clientServices,
//             styleAndColor,
//             seo,
//             aboutCompany,
//             aboutMe,
//             accordion,
//             gallery,
//             jobs,
//             testimonials,
//             review,
//             mediaIcon,
//             socialMedia,
//             uploadMedia,
//             status,
//             cardName,
//             type,
//             // cardId,
//         } = req.body;

//         // 🧠 Build dynamic update object (PATCH-safe)
//         const cardUpdates: Record<string, any> = {};
//         if (yourInformation) cardUpdates.yourInformation = yourInformation;
//         if (clientServices) cardUpdates.clientServices = clientServices;
//         if (styleAndColor) cardUpdates.styleAndColor = styleAndColor;
//         if (seo) cardUpdates.seo = seo;
//         if (status) cardUpdates.status = status;
//         if (type) cardUpdates.type = type;
//         if (cardName) cardUpdates.cardName = cardName;

//         // ✅ Update main card document (only sent fields)
//         const updatedCard = await CardInfo.findByIdAndUpdate(cardId, cardUpdates, {
//             new: true,
//             runValidators: true,
//         });

//         if (!updatedCard) {
//             return res
//                 .status(404)
//                 .json({ success: false, message: "Card not found" });
//         }

//         // ✅ Helper for partial upsert
//         const upsert = async (
//             Model: any,
//             filter: Record<string, any>,
//             data?: Record<string, any>
//         ) => {
//             if (!data) return;
//             const existing = await Model.findOne(filter);
//             if (existing) {
//                 const cleanData: Record<string, any> = {};
//                 for (const key in data) {
//                     if (data[key] !== undefined) cleanData[key] = data[key];
//                 }
//                 await Model.findOneAndUpdate(filter, cleanData, { new: true });
//             } else {
//                 await Model.create({ ...data, cardId });
//             }
//         };

//         // ✅ Upsert related / nested models if provided
//         await upsert(AboutSection, { cardId, sectionType: "aboutCompany" }, aboutCompany);
//         await upsert(AboutSection, { cardId, sectionType: "aboutMe" }, aboutMe);
//         await upsert(Accordion, { cardId }, accordion);
//         await upsert(Gallery, { cardId }, gallery);
//         // await upsert(Job, { cardId }, jobs);
//         // await upsert(Testimonial, { cardId }, testimonials);

//         await Job.updateOne(
//             { cardId },
//             { $set: jobs },
//             { upsert: true }
//         );

//         await Testimonial.updateOne(
//             { cardId },
//             { $set: testimonials },
//             { upsert: true }
//         );
//         await upsert(Review, { cardId }, review);
//         await upsert(MediaIcon, { cardId }, mediaIcon);
//         await upsert(SocialMedia, { cardId }, socialMedia);
//         await upsert(UploadMedia, { cardId }, uploadMedia);

//         res.status(200).json({
//             success: true,
//             message: "Card updated successfully",
//             card: updatedCard,
//         });
//     } catch (error: any) {
//         console.error(error);
//         res.status(500).json({
//             success: false,
//             message: error.message || "Something went wrong",
//         });
//     }
// };

// export const updateStatus = async (req: Request, res: Response) => {
//     try {
//         const { id, status } = req.body;

//         // Update the card by ID
//         const updatedCard = await CardInfo.findByIdAndUpdate(
//             id,
//             { $set: { status } },
//             { new: true } // returns the updated document
//         );

//         if (!updatedCard) {
//             return res.status(StatusCode.NOT_FOUND).json({
//                 message: "Card not found.",
//             });
//         }

//         return res.status(StatusCode.OK).json({
//             message: "Status updated successfully.",
//             data: updatedCard,
//         });
//     } catch (error: any) {
//         console.error("❌ Error in updateStatus:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message,
//         });
//     }
// };

// export const getAllCards = async (req: Request, res: Response) => {
//     try {
//         const userId = (req as any).user.id;

//         const cards = await CardInfo.find({ userId }).lean();

//         if (!cards || cards.length === 0) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         // ✅ Map cards with subscription info
//         const cardsWithSubscription = cards.map(card => ({
//             _id: card._id,
//             cardName: card.cardName,
//             planType: card.planType,
//             subscriptionId: card.subscriptionId,
//             status: card.status,
//             type: card.type,
//             addons: card.addons,
//             hasPaidSetupFee: card.hasPaidSetupFee,
//             subscriptionStartDate: card.subscriptionStartDate,
//             createdAt: card.createdAt,
//             isCanceling: card.isCanceling || false,   
//             cancelAt: card.cancelAt || null,          
//         }));

//         return res.status(StatusCode.OK).json({
//             message: Messages.USER_CARDS_FETCHED,
//             cards: cardsWithSubscription
//         });
//     } catch (error: any) {
//         console.error(error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message
//         });
//     }
// };

// export const getSingleCard = async (req: Request, res: Response) => {
//     try {
//         const cardId = req.query.id as string;
//         const userId = req.query.userId as string | undefined;

//         if (!cardId) {
//             return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
//         }

//         // 🔹 Find active subscription for THIS card only
//         let activePlan = null;

//         if (userId) {
//             activePlan = await Plan.findOne({
//                 userId,
//                 cardId,
//                 status: "active"
//             });
//         }

//         let card;

//         // 🔹 If no active plan → treat as forever free
//         if (!activePlan) {
//             card = await getforever freeCardDetailsById(cardId);
//         } else {
//             card = await getCardDetailsById(cardId);
//         }

//         if (!card) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         return res.status(StatusCode.OK).json({
//             message: Messages.USER_CARD_FETCHED,
//             card
//         });

//     } catch (error: any) {
//         console.error("Error in getSingleCard:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message
//         });
//     }
// };

// // new
// // export const getSingleCard = async (req: Request, res: Response): Promise<Response> => {
// //     try {
// //         const cardId = req.query.id as string;
// //         const userId = req.query.userId as string | undefined;

// //         if (!cardId) {
// //             return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
// //         }

// //         // Fetch user if userId provided
// //         let user;
// //         if (userId) {
// //             user = await User.findById(userId);
// //             if (!user) {
// //                 return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
// //             }
// //         }

// //         // Determine user plan
// //         const plan = user?.planAvailed?.trim().toLowerCase();

// //         // Fetch the card based on plan
// //         let card: any;
// //         if (plan === "forever free" || plan === "Reach forever free") {
// //             card = await getforever freeCardDetailsById(cardId);
// //         } else {
// //             card = await getCardDetailsById(cardId);
// //         }

// //         if (!card) {
// //             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
// //         }

// //         // Convert single-element arrays to objects
// //         const unwrapSingleArray = (field: string) => {
// //             if (card[field] && Array.isArray(card[field])) {
// //                 card[field] = card[field][0] || null;
// //             }
// //         };

// //         unwrapSingleArray("mediaicons");
// //         unwrapSingleArray("socialMedia");
// //         // unwrapSingleArray("uploadMedia");

// //         return res.status(StatusCode.OK).json({
// //             message: Messages.USER_CARD_FETCHED,
// //             card
// //         });

// //     } catch (error: any) {
// //         console.error("Error in getSingleCard:", error);
// //         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
// //             message: Messages.INTERNAL_SERVER_ERROR,
// //             error: error.message
// //         });
// //     }
// // };

// // old
// export const viewCard = async (req: Request, res: Response) => {
//     try {
//         const cardId = req.query.id as string;
//         const userId = req.query.userId as string | undefined;

//         if (!cardId) {
//             return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
//         }

//         // Fetch user if userId is provided
//         let user = null;
//         if (userId) {
//             user = await User.findById(userId);
//             if (!user) {
//                 return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//             }
//         }

//         const cardDetails = await CardInfo.findById(cardId);
//         // return res.json({ cardDetails });

//         // return res.json({ user });
//         // Get correct card based on user’s plan
//         const normalizedUserPlan = user?.planAvailed?.trim().toLowerCase();
//         const normalizedCardPlan = cardDetails?.type?.trim().toLowerCase();
//         const isForeverforever free = (plan?: string) =>
//             plan === "forever forever free" || plan === "forever free" || plan === "reach forever free";

//         let card;
//         if (user && isForeverforever free(normalizedUserPlan)) {
//             card = await getforever freeCardDetailsById(cardId);
//         } else if (cardDetails && isForeverforever free(normalizedCardPlan)) {
//             card = await getforever freeCardDetailsById(cardId);
//         }
//         else {
//             card = await getCardDetailsById(cardId);
//         }

//         if (!card) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         console.log("UserId:", userId);
//         console.log("Card status:", card.status);

//         // If no user looking & card inactive → BLOCK
//         if (!userId && card.status === "inactive") {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         // If user is logged-in but NOT owner and card inactive → BLOCK  
//         if (userId && card.status === "inactive" && userId !== String(card.userId)) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         // Otherwise, return the card
//         return res.status(StatusCode.OK).json({
//             message: Messages.USER_CARD_FETCHED,
//             card,
//         });

//     } catch (error: any) {
//         console.error("Error in viewCard:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message,
//         });
//     }
// };

// // new
// // export const viewCard = async (req: Request, res: Response): Promise<Response> => {
// //     try {
// //         const cardId = req.query.id as string;
// //         const userId = req.query.userId as string | undefined;

// //         if (!cardId) {
// //             return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
// //         }

// //         // Fetch user if userId provided
// //         let user;
// //         if (userId) {
// //             user = await User.findById(userId);
// //             if (!user) {
// //                 return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
// //             }
// //         }

// //         // Fetch basic card info to check type
// //         const cardDetails = await CardInfo.findById(cardId).lean();

// //         // Determine which card details to fetch
// //         let card: any;
// //         if (user && (user.planAvailed?.trim().toLowerCase() === "forever free" || user.planAvailed?.trim().toLowerCase() === "reach forever free")) {
// //             card = await getforever freeCardDetailsById(cardId);
// //         } else if (cardDetails && cardDetails.type?.toLowerCase() === "forever free") {
// //             card = await getforever freeCardDetailsById(cardId);
// //         } else {
// //             card = await getCardDetailsById(cardId);
// //         }

// //         if (!card) {
// //             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
// //         }

// //         console.log("UserId:", userId);
// //         console.log("Card status:", card.status);

// //         // Block access if card inactive and user not allowed
// //         if (!userId && card.status === "inactive") {
// //             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
// //         }
// //         if (userId && card.status === "inactive" && userId !== String(card.userId)) {
// //             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
// //         }

// //         // 🟢 Convert single-element arrays to objects
// //         const unwrapSingleArray = (field: string) => {
// //             if (card[field] && Array.isArray(card[field])) {
// //                 card[field] = card[field][0] || null;
// //             }
// //         };

// //         unwrapSingleArray("mediaicons");
// //         unwrapSingleArray("socialMedia");
// //         // unwrapSingleArray("uploadMedia");

// //         // Return final card
// //         return res.status(StatusCode.OK).json({
// //             message: Messages.USER_CARD_FETCHED,
// //             card,
// //         });

// //     } catch (error: any) {
// //         console.error("Error in viewCard:", error);
// //         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
// //             message: Messages.INTERNAL_SERVER_ERROR,
// //             error: error.message,
// //         });
// //     }
// // };

// export const deleteCard = async (req: Request, res: Response) => {
//     try {
//         const { cardId } = req.params;

//         if (!cardId) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: "Card ID is required"
//             });
//         }

//         // Check if the card exists
//         const card = await CardInfo.findById(cardId);
//         if (!card) {
//             return res.status(StatusCode.NOT_FOUND).json({
//                 message: "Card not found"
//             });
//         }

//         // ✅ Delete related data
//         await Promise.all([
//             SocialMedia.deleteMany({ cardId }),
//             Testimonial.deleteMany({ cardId }),
//             Gallery.deleteMany({ cardId }),
//             UploadMedia.deleteMany({ cardId }),
//             AboutSection.deleteMany({ cardId }),
//             AboutSection.deleteMany({ cardId }),
//             Job.deleteMany({ cardId }),
//             Accordion.deleteMany({ cardId }),
//             MediaIcon.deleteMany({ cardId }),
//             Review.deleteMany({ cardId }),
//         ]);

//         // ✅ Optionally delete uploaded files (if stored locally)
//         // const uploadsDir = path.join(__dirname, "../../uploads");
//         // const deleteFiles = async (dir: string) => {
//         //     if (fs.existsSync(dir)) {
//         //         fs.readdirSync(dir).forEach(file => {
//         //             const filePath = path.join(dir, file);
//         //             fs.unlinkSync(filePath);
//         //         });
//         //     }
//         // };
//         // await deleteFiles(uploadsDir);

//         // ✅ Finally delete the card itself
//         await CardInfo.findByIdAndDelete(cardId);

//         return res.status(StatusCode.OK).json({
//             message: "Card and all associated data deleted successfully."
//         });

//     } catch (error: any) {
//         console.error("Error deleting card:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message
//         });
//     }
// };

// export const deleteMedia = async (req: Request, res: Response) => {
//     try {
//         const { id, key } = req.body;

//         if (key === "uploadMedia") {
//             await UploadMedia.findByIdAndDelete(id);
//         }
//         else if (key === "socialMedia") {
//             await SocialMedia.findByIdAndDelete(id);
//         }
//         else if (key === "testimonials") {
//             await Testimonial.findByIdAndDelete(id);
//         }
//         else if (key === "gallery") {
//             await Gallery.findByIdAndDelete(id);
//         }
//         return res.status(StatusCode.OK).json({
//             message: Messages.MEDIA_DELETED,
//         });
//     } catch (error: any) {
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
//     }
// }

// // Admin

// export const getAllUsersCards = async (req: Request, res: Response) => {
//     try {
//         // Fetch users with selected fields
//         const cards = await CardInfo.find()
//             .select("cardName createdAt status type").populate({ path: "userId", select: "firstName lastName planAvailed" });

//         // For each user, count their cards
//         return res.status(200).json({
//             success: true,
//             cards,
//         });

//     } catch (err) {
//         console.error(err);
//         return res.status(500).json({ message: "Server error" });
//     }
// };

// export const getUserSingleCard = async (req: Request, res: Response) => {
//     try {

//         const userId = (req as any).params.id;
//         // Fetch users with selected fields
//         const cards = await CardInfo.find({ userId: userId }).select("cardName createdAt status type").populate({ path: "userId", select: "firstName lastName planAvailed" });

//         // For each user, count their cards
//         return res.status(200).json({
//             success: true,
//             cards,
//         });

//     } catch (err) {
//         console.error(err);
//         return res.status(500).json({ message: "Server error" });
//     }
// };

import { Request, Response } from "express"
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { userCards } from "../queries";
import {
    createCardInfo, getCardDetailsById, findCardById,
    getForeverFreeCardDetailsById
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

const normalizeCardPlanType = (rawPlanType: unknown): string => {
    if (typeof rawPlanType !== "string") return "forever free";
    const normalized = rawPlanType.trim().toLowerCase();
    return normalized || "forever free";
};

export const createCard = async (req: Request, res: Response) => {
    try {
        const {
            yourInformation,
            clientServices,
            styleAndColor,
            seo,
            aboutCompany,
            aboutMe,
            accordion,
            gallery,
            jobs,
            testimonials,
            review,
            mediaIcon,
            socialMedia,
            uploadMedia
        } = req.body;

        const incomingType = normalizeCardPlanType(req.body.type);

        const card = await CardInfo.create({
            userId: (req as any)?.user?.id,
            cardName: req.body.cardName,
            status: req.body.status || "active",
            type: incomingType,
            planType: incomingType,
            yourInformation,
            clientServices,
            styleAndColor,
            seo
        });

        // Save related models (link by cardId)
        if (aboutCompany) await AboutSection.create({ ...aboutCompany, cardId: card._id });
        if (aboutMe) await AboutSection.create({ ...aboutMe, cardId: card._id });
        if (accordion) await Accordion.create({ ...accordion, cardId: card._id });
        if (gallery) await Gallery.create({ ...gallery, cardId: card._id });
        if (jobs) await Job.create({ ...jobs, cardId: card._id });
        if (testimonials) await Testimonial.create({ ...testimonials, cardId: card._id });
        if (review) await Review.create({ ...review, cardId: card._id });
        if (mediaIcon) await MediaIcon.create({ ...mediaIcon, cardId: card._id });
        if (socialMedia) await SocialMedia.create({ ...socialMedia, cardId: card._id });
        // if (mediaIcon?.length) await MediaIcon.insertMany(mediaIcon.map((m: any) => ({ ...m, cardId: card._id })));
        // if (socialMedia?.length) await SocialMedia.insertMany(socialMedia.map((s: any) => ({ ...s, cardId: card._id })));
        if (uploadMedia) await UploadMedia.create({ ...uploadMedia, cardId: card._id });

        res.status(201).json({ success: true, card });
    } catch (err: any) {
        res.status(500).json({ success: false, message: err.message });
    }
};

interface UpdateCardRequest extends Request {
    params: {
        cardId: string;
    };
    body: {
        yourInformation?: any;
        clientServices?: any;
        styleAndColor?: any;
        seo?: any;
        aboutCompany?: any;
        aboutMe?: any;
        accordion?: any;
        gallery?: any;
        jobs?: any;
        testimonials?: any;
        review?: any;
        uploadMedia?: any;
        mediaIcon?: any[];
        socialMedia?: any[];
        status?: string;
        type?: string;
        cardName?: string;
    };
}

export const updateCard = async (req: UpdateCardRequest, res: Response) => {
    try {
        const { cardId } = req.params;
        const {
            yourInformation,
            clientServices,
            styleAndColor,
            seo,
            aboutCompany,
            aboutMe,
            accordion,
            gallery,
            jobs,
            testimonials,
            review,
            mediaIcon,
            socialMedia,
            uploadMedia,
            status,
            cardName,
            type,
            // cardId,
        } = req.body;

        // 🧠 Build dynamic update object (PATCH-safe)
        const cardUpdates: Record<string, any> = {};
        if (yourInformation) cardUpdates.yourInformation = yourInformation;
        if (clientServices) cardUpdates.clientServices = clientServices;
        if (styleAndColor) cardUpdates.styleAndColor = styleAndColor;
        if (seo) cardUpdates.seo = seo;
        if (status) cardUpdates.status = status;
        if (type) {
            const normalizedType = normalizeCardPlanType(type);
            cardUpdates.type = normalizedType;
            cardUpdates.planType = normalizedType;
        }
        if (cardName) cardUpdates.cardName = cardName;

        // ✅ Update main card document (only sent fields)
        const updatedCard = await CardInfo.findByIdAndUpdate(cardId, cardUpdates, {
            new: true,
            runValidators: true,
        });

        if (!updatedCard) {
            return res
                .status(404)
                .json({ success: false, message: "Card not found" });
        }

        // ✅ Helper for partial upsert
        const upsert = async (
            Model: any,
            filter: Record<string, any>,
            data?: Record<string, any>
        ) => {
            if (!data) return;
            const existing = await Model.findOne(filter);
            if (existing) {
                const cleanData: Record<string, any> = {};
                for (const key in data) {
                    if (data[key] !== undefined) cleanData[key] = data[key];
                }
                await Model.findOneAndUpdate(filter, cleanData, { new: true });
            } else {
                await Model.create({ ...data, cardId });
            }
        };

        // ✅ Upsert related / nested models if provided
        await upsert(AboutSection, { cardId, sectionType: "aboutCompany" }, aboutCompany);
        await upsert(AboutSection, { cardId, sectionType: "aboutMe" }, aboutMe);
        await upsert(Accordion, { cardId }, accordion);
        await upsert(Gallery, { cardId }, gallery);
        // await upsert(Job, { cardId }, jobs);
        // await upsert(Testimonial, { cardId }, testimonials);

        await Job.updateOne(
            { cardId },
            { $set: jobs },
            { upsert: true }
        );

        await Testimonial.updateOne(
            { cardId },
            { $set: testimonials },
            { upsert: true }
        );
        await upsert(Review, { cardId }, review);
        await upsert(MediaIcon, { cardId }, mediaIcon);
        await upsert(SocialMedia, { cardId }, socialMedia);
        await upsert(UploadMedia, { cardId }, uploadMedia);

        res.status(200).json({
            success: true,
            message: "Card updated successfully",
            card: updatedCard,
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: error.message || "Something went wrong",
        });
    }
};

export const updateStatus = async (req: Request, res: Response) => {
    try {
        const { id, status } = req.body;

        // Update the card by ID
        const updatedCard = await CardInfo.findByIdAndUpdate(
            id,
            { $set: { status } },
            { new: true } // returns the updated document
        );

        if (!updatedCard) {
            return res.status(StatusCode.NOT_FOUND).json({
                message: "Card not found.",
            });
        }

        return res.status(StatusCode.OK).json({
            message: "Status updated successfully.",
            data: updatedCard,
        });
    } catch (error: any) {
        console.error("❌ Error in updateStatus:", error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message,
        });
    }
};

export const getAllCards = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;

        const cards = await userCards(userId);

        const normalizedCards = cards.map((card: any) => ({
            ...card,
            type: card.type || card.planType || "forever free",
            planType: card.planType || card.type || "forever free",
        }));

        if (!cards || cards.length === 0) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        return res.status(StatusCode.OK).json({
            message: Messages.USER_CARDS_FETCHED,
            cards: normalizedCards
        });
    } catch (error: any) {
        console.error(error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message
        });
    }
};

// old
export const getSingleCard = async (req: Request, res: Response) => {
    try {
        const cardId = req.query.id as string;
        const userId = req.query.userId as string | undefined;

        let user = null;

        if (userId) {
            user = await User.findById(userId);
            if (!user) {
                return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
            }
        }

        let plan = user?.planAvailed?.trim().toLowerCase();

        let card;

        if (plan === "forever free" || plan === "Reach forever free") {
            card = await getForeverFreeCardDetailsById(cardId);
        } else {
            card = await getCardDetailsById(cardId);
        }

        if (!card) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        return res.status(StatusCode.OK).json({
            message: Messages.USER_CARD_FETCHED,
            card
        });

    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message
        });
    }
}

// new
// export const getSingleCard = async (req: Request, res: Response): Promise<Response> => {
//     try {
//         const cardId = req.query.id as string;
//         const userId = req.query.userId as string | undefined;

//         if (!cardId) {
//             return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
//         }

//         // Fetch user if userId provided
//         let user;
//         if (userId) {
//             user = await User.findById(userId);
//             if (!user) {
//                 return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//             }
//         }

//         // Determine user plan
//         const plan = user?.planAvailed?.trim().toLowerCase();

//         // Fetch the card based on plan
//         let card: any;
//         if (plan === "forever free" || plan === "Reach forever free") {
//             card = await getforever freeCardDetailsById(cardId);
//         } else {
//             card = await getCardDetailsById(cardId);
//         }

//         if (!card) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         // Convert single-element arrays to objects
//         const unwrapSingleArray = (field: string) => {
//             if (card[field] && Array.isArray(card[field])) {
//                 card[field] = card[field][0] || null;
//             }
//         };

//         unwrapSingleArray("mediaicons");
//         unwrapSingleArray("socialMedia");
//         // unwrapSingleArray("uploadMedia");

//         return res.status(StatusCode.OK).json({
//             message: Messages.USER_CARD_FETCHED,
//             card
//         });

//     } catch (error: any) {
//         console.error("Error in getSingleCard:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message
//         });
//     }
// };

// old
export const viewCard = async (req: Request, res: Response) => {
    try {
        const cardId = req.query.id as string;
        const userId = req.query.userId as string | undefined;

        if (!cardId) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
        }

        // Fetch user if userId is provided
        let user = null;
        if (userId) {
            user = await User.findById(userId);
            if (!user) {
                return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
            }
        }

        const cardDetails = await CardInfo.findById(cardId);
        // return res.json({ cardDetails });

        // return res.json({ user });
        // Get correct card based on user’s plan
        let card;
        if (user && (user.planAvailed === "forever free" || user.planAvailed === "Reach forever free")) {
            card = await getForeverFreeCardDetailsById(cardId);
        } else if (cardDetails && (cardDetails.type == "forever free")) {
            card = await getForeverFreeCardDetailsById(cardId);
        }
        else {
            card = await getCardDetailsById(cardId);
        }

        if (!card) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        console.log("UserId:", userId);
        console.log("Card status:", card.status);

        // If no user looking & card inactive → BLOCK
        if (!userId && card.status === "inactive") {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        // If user is logged-in but NOT owner and card inactive → BLOCK  
        if (userId && card.status === "inactive" && userId !== String(card.userId)) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        // Otherwise, return the card
        return res.status(StatusCode.OK).json({
            message: Messages.USER_CARD_FETCHED,
            card,
        });

    } catch (error: any) {
        console.error("Error in viewCard:", error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message,
        });
    }
};

// new
// export const viewCard = async (req: Request, res: Response): Promise<Response> => {
//     try {
//         const cardId = req.query.id as string;
//         const userId = req.query.userId as string | undefined;

//         if (!cardId) {
//             return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
//         }

//         // Fetch user if userId provided
//         let user;
//         if (userId) {
//             user = await User.findById(userId);
//             if (!user) {
//                 return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//             }
//         }

//         // Fetch basic card info to check type
//         const cardDetails = await CardInfo.findById(cardId).lean();

//         // Determine which card details to fetch
//         let card: any;
//         if (user && (user.planAvailed?.trim().toLowerCase() === "forever free" || user.planAvailed?.trim().toLowerCase() === "reach forever free")) {
//             card = await getforever freeCardDetailsById(cardId);
//         } else if (cardDetails && cardDetails.type?.toLowerCase() === "forever free") {
//             card = await getforever freeCardDetailsById(cardId);
//         } else {
//             card = await getCardDetailsById(cardId);
//         }

//         if (!card) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         console.log("UserId:", userId);
//         console.log("Card status:", card.status);

//         // Block access if card inactive and user not allowed
//         if (!userId && card.status === "inactive") {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }
//         if (userId && card.status === "inactive" && userId !== String(card.userId)) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }

//         // 🟢 Convert single-element arrays to objects
//         const unwrapSingleArray = (field: string) => {
//             if (card[field] && Array.isArray(card[field])) {
//                 card[field] = card[field][0] || null;
//             }
//         };

//         unwrapSingleArray("mediaicons");
//         unwrapSingleArray("socialMedia");
//         // unwrapSingleArray("uploadMedia");

//         // Return final card
//         return res.status(StatusCode.OK).json({
//             message: Messages.USER_CARD_FETCHED,
//             card,
//         });

//     } catch (error: any) {
//         console.error("Error in viewCard:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message,
//         });
//     }
// };

export const deleteCard = async (req: Request, res: Response) => {
    try {
        const { cardId } = req.params;

        if (!cardId) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: "Card ID is required"
            });
        }

        // Check if the card exists
        const card = await CardInfo.findById(cardId);
        if (!card) {
            return res.status(StatusCode.NOT_FOUND).json({
                message: "Card not found"
            });
        }

        // ✅ Delete related data
        await Promise.all([
            SocialMedia.deleteMany({ cardId }),
            Testimonial.deleteMany({ cardId }),
            Gallery.deleteMany({ cardId }),
            UploadMedia.deleteMany({ cardId }),
            AboutSection.deleteMany({ cardId }),
            AboutSection.deleteMany({ cardId }),
            Job.deleteMany({ cardId }),
            Accordion.deleteMany({ cardId }),
            MediaIcon.deleteMany({ cardId }),
            Review.deleteMany({ cardId }),
        ]);

        // ✅ Optionally delete uploaded files (if stored locally)
        // const uploadsDir = path.join(__dirname, "../../uploads");
        // const deleteFiles = async (dir: string) => {
        //     if (fs.existsSync(dir)) {
        //         fs.readdirSync(dir).forEach(file => {
        //             const filePath = path.join(dir, file);
        //             fs.unlinkSync(filePath);
        //         });
        //     }
        // };
        // await deleteFiles(uploadsDir);

        // ✅ Finally delete the card itself
        await CardInfo.findByIdAndDelete(cardId);

        return res.status(StatusCode.OK).json({
            message: "Card and all associated data deleted successfully."
        });

    } catch (error: any) {
        console.error("Error deleting card:", error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message
        });
    }
};

export const deleteMedia = async (req: Request, res: Response) => {
    try {
        const { id, key } = req.body;

        if (key === "uploadMedia") {
            await UploadMedia.findByIdAndDelete(id);
        }
        else if (key === "socialMedia") {
            await SocialMedia.findByIdAndDelete(id);
        }
        else if (key === "testimonials") {
            await Testimonial.findByIdAndDelete(id);
        }
        else if (key === "gallery") {
            await Gallery.findByIdAndDelete(id);
        }
        return res.status(StatusCode.OK).json({
            message: Messages.MEDIA_DELETED,
        });
    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

// Admin

export const getAllUsersCards = async (req: Request, res: Response) => {
    try {
        // Fetch users with selected fields
        const cards = await CardInfo.find()
            .select("cardName createdAt status type").populate({ path: "userId", select: "firstName lastName planAvailed" });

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
        const cards = await CardInfo.find({ userId: userId }).select("cardName createdAt status type").populate({ path: "userId", select: "firstName lastName planAvailed" });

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