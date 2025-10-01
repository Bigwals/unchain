import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { userCards } from "../queries";
import {
    createCardInfo, getCardDetailsById, socialMediaDetails,
    uploadMedia, testimonialDetails, galleryFiles, findCardByIdAndUpdate,
    findCardById
} from "../services/cardService";
import { UploadMedia } from "../models/uploadMediaModel";
import { SocialMedia } from "../models/socialMediaModel";
import { Testimonial } from "../models/testimonialModel";
import { Gallery } from "../models/galleryModel";

export const createCard = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        // const files = (req as any).; // file names from middleware
        const files = (req as any).files; // file names from middleware

        const {
            cardName, personalProfile, email, phoneNumber, colors,
            companyName, aboutCompany, aboutMe, metaTitle, metaDescription,
            keywords, setAnAppointment, payment_shopping_link, socialMedia, testimonials
        } = req.body;

        const aboutCompanyMediaUrl = files.find((file: any) => file.fieldname === "companyMedia");
        const aboutMeMediaUrl = files.find((file: any) => file.fieldname === "aboutMedia");
        const headShotImageUrl = files.find((file: any) => file.fieldname === "headShotImage");
        const businessLogoUrl = files.find((file: any) => file.fieldname === "businessLogo");
        const backgroundImageUrl = files.find((file: any) => file.fieldname === "backgroundImage");

        const profileInfo = {
            cardName,
            personalProfile,
            email,
            phoneNumber
        };
        // return res.status(StatusCode.OK).json({ data: cardInfo });

        const aboutCompanyInfo = {
            name: companyName,
            description: aboutCompany,
            mediaUrl: aboutCompanyMediaUrl ? aboutCompanyMediaUrl.filename : null,
        };
        // return res.status(StatusCode.OK).json({ data: cardInfo });

        const aboutMeInfo = {
            description: aboutMe,
            mediaUrl: aboutMeMediaUrl ? aboutMeMediaUrl.filename : null,
        };
        // return res.status(StatusCode.OK).json({ data: cardInfo });

        const clientServices = {
            setAnAppointment,
            payment_shopping_link
        };
        // return res.status(StatusCode.OK).json({ data: cardInfo });

        const seo = {
            metaTitle,
            metaDescription,
            keywords
        }
        // return res.status(StatusCode.OK).json({ data: cardInfo });

        // Save Card Info
        const cardInfo = await createCardInfo(
            userId,
            profileInfo,
            aboutCompanyInfo,
            aboutMeInfo,
            colors,
            clientServices,
            seo
        );

        // return res.status(StatusCode.OK).json({ data: cardInfo });

        // Save Images
        const uploadedMedia = await uploadMedia(
            cardInfo.id,
            headShotImageUrl ? headShotImageUrl.filename : null,
            businessLogoUrl ? businessLogoUrl.filename : null,
            backgroundImageUrl ? backgroundImageUrl.filename : null,

        );

        if (!uploadedMedia) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading media" })
        }

        // Save Social Media
        const socialMediaLinks = await socialMediaDetails(cardInfo.id, socialMedia, files);

        if (!socialMediaLinks) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading social media" })
            // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR })
        }

        // Save testimonials
        const testimonialDetail = await testimonialDetails(cardInfo.id, testimonials, files);

        if (!testimonialDetail) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading testimonials" })
            // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR })
        }

        // Save gallery
        const gallery = await galleryFiles(cardInfo.id, files);

        if (!gallery) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading gallery" })
            // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR })
        }

        return res.status(StatusCode.CREATED).json({ message: "Success", cardInfo, uploadMedia: uploadedMedia, socialMediaLinks, testimonialDetail, gallery });
        // return res.status(StatusCode.CREATED).json({ message: "Success", cardInfo: { cardInfo, uploadedMedia, socialMediaLinks, testimonialDetail } });

    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

export const updateCard = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        // const files = (req as any).; // file names from middleware
        const files = (req as any).files; // file names from middleware
        // return res.json({userId});
        const {
            cardId, cardName, personalProfile, email, phoneNumber, colors,
            companyName, aboutCompany, aboutMe, metaTitle, metaDescription,
            keywords, setAnAppointment, payment_shopping_link, socialMedia,
            testimonials,
        } = req.body;
        // return res.json({data: req.body});
        const aboutCompanyMediaUrl = files.find((file: any) => file.fieldname === "companyMedia");
        const aboutMeMediaUrl = files.find((file: any) => file.fieldname === "aboutMedia");
        const headShotImageUrl = files.find((file: any) => file.fieldname === "headShotImage");
        const businessLogoUrl = files.find((file: any) => file.fieldname === "businessLogo");
        const backgroundImageUrl = files.find((file: any) => file.fieldname === "backgroundImage");

        const profileInfo = {
            cardName,
            personalProfile,
            email,
            phoneNumber
        };
        // return res.status(StatusCode.OK).json({ data: profileInfo });

        const aboutCompanyInfo = {
            name: companyName,
            description: aboutCompany,
            mediaUrl: aboutCompanyMediaUrl ? aboutCompanyMediaUrl.filename : null,
        };
        // return res.status(StatusCode.OK).json({ data: aboutCompanyInfo });

        const aboutMeInfo = {
            description: aboutMe,
            mediaUrl: aboutMeMediaUrl ? aboutMeMediaUrl.filename : null,
        };
        // return res.status(StatusCode.OK).json({ data: aboutMeInfo });

        const clientServices = {
            setAnAppointment,
            payment_shopping_link
        };
        // return res.status(StatusCode.OK).json({ data: clientServices });

        const seo = {
            metaTitle,
            metaDescription,
            keywords
        }
        // return res.status(StatusCode.OK).json({ data: seo });

        // Update Images
        const cardInfo = await findCardByIdAndUpdate(
            cardId,
            profileInfo,
            aboutCompanyInfo,
            aboutMeInfo,
            colors,
            clientServices,
            seo
        );

        // Update Images
        const uploadedMedia = await uploadMedia(
            cardInfo?.id,
            headShotImageUrl ? headShotImageUrl.filename : null,
            businessLogoUrl ? businessLogoUrl.filename : null,
            backgroundImageUrl ? backgroundImageUrl.filename : null,
        );

        if (!uploadedMedia) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading media" })
        }

        // Update Social Media
        const socialMediaLinks = await socialMediaDetails(cardInfo?.id, socialMedia, files);

        if (!socialMediaLinks) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading social media" })
            // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR })
        }

        // Update testimonials
        const testimonialDetail = await testimonialDetails(cardInfo?.id, testimonials, files);

        if (!testimonialDetail) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading testimonials" })
            // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR })
        }

        // Update gallery
        const gallery = await galleryFiles(cardInfo?.id, files);

        if (!gallery) {
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Error while uploading gallery" })
            // return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR })
        }
        // return res.json({message: "Something is write."})
        return res.status(StatusCode.CREATED).json({ message: "Success", cardInfo, socialMediaLinks, upload: uploadedMedia, testimonialDetail, gallery });
        // return res.status(StatusCode.CREATED).json({ message: "Success", cardInfo: { cardInfo, uploadedMedia, socialMediaLinks, testimonialDetail } });

    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

export const getAllCards = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;

        const cards = await userCards(userId);

        if (!cards || cards.length === 0) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        return res.status(StatusCode.OK).json({
            message: Messages.USER_CARDS_FETCHED,
            cards
        });
    } catch (error: any) {
        console.error(error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message
        });
    }
};

export const getSingleCard = async (req: Request, res: Response) => {
    try {
        const cardId = req.query.id;
        const card = await getCardDetailsById(cardId as string);

        if (!card) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        return res.status(StatusCode.OK).json({
            message: Messages.USER_CARD_FETCHED,
            card
        });
    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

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