import { ObjectId } from "mongoose";
import { CardInfo } from "../models/cardInfoModel"
import { UploadMedia } from "../models/uploadMediaModel";
import { SocialMedia } from "../models/socialMediaModel";
import { ISocialMedia, ITestimonials } from "../types/interface";
import { Testimonial } from "../models/testimonialModel";
import { Gallery } from "../models/galleryModel";

export const createCardInfo = async (userId: ObjectId, profileInfo: object, aboutCompanyInfo: object,
    aboutMeInfo: object, colors: [], clientServices: object, seo: object) => {
    let colorsData = colors;
    if (typeof colors === "string") {
        colorsData = JSON.parse(colors);
    }
    return await CardInfo.create({
        userId,
        profileInfo,
        aboutCompanyInfo,
        aboutMeInfo,
        colors: colorsData,
        clientServices,
        seo
    });
};

export const uploadMedia = async (cardId: ObjectId, headShotImageUrl: string,
    businessLogoUrl: string, backgroundImageUrl: string) => {
    const uploadedMedia = await UploadMedia.create({
        cardId,
        headShotImageUrl,
        businessLogoUrl,
        backgroundImageUrl,
    });
    return uploadedMedia;
}

export const socialMediaDetails = async (
    cardId: ObjectId,
    socialMedia: ISocialMedia[],
    files: Express.Multer.File[]
) => {
    const results = await Promise.all(
        socialMedia.map(async (sm, index) => {
            const socialMediaFile = files.find(
                (file) => file.fieldname === `socialMedia[${index}][icon]`
            );
            if (sm.id) {
                // Update existing record
                return await SocialMedia.findByIdAndUpdate(
                    sm.id,
                    {
                        $set: {
                            cardId,
                            title: sm.title,
                            url: sm.url,
                            // icon: socialMediaFile ? socialMediaFile.fieldname : socialMediaFile?.icon ?? null
                            icon: socialMediaFile ? socialMediaFile.fieldname : null
                        },
                    },
                    { new: true }
                );
            } else {
                // Create new record
                return await SocialMedia.create({
                    cardId,
                    title: sm.title,
                    url: sm.url,
                    icon: socialMediaFile ? socialMediaFile.fieldname : null
                });
            }
        })
    );
    return results;
};

export const testimonialDetails = async (
    cardId: ObjectId,
    testimonials: ITestimonials[],
    files: Express.Multer.File[]
) => {
    const testimonialsDetail = await Promise.all(
        testimonials.map(async (testimonial, index) => {
            const testimonialFile = files.find(
                (file) => file.fieldname === `testimonials[${index}][imageUrl]`
            );

            if (testimonial.id) {
                // Update existing testimonial
                return await Testimonial.findByIdAndUpdate(
                    testimonial.id,
                    {
                        $set: {
                            cardId,
                            name: testimonial.name,
                            company: testimonial.company,
                            description: testimonial.description,
                            imageUrl: testimonialFile ? testimonialFile.filename : testimonial?.imageUrl ?? null,
                        },
                    },
                    { new: true }
                );
            } else {
                // Create new testimonial
                return await Testimonial.create({
                    cardId,
                    name: testimonial.name,
                    company: testimonial.company,
                    description: testimonial.description,
                    imageUrl: testimonialFile ? testimonialFile.filename : null,
                });
            }
        })
    );
    return testimonialsDetail;
};

export const galleryFiles = async (cardId: ObjectId, files: Express.Multer.File[]) => {
    // Collect all gallery files
    const galleryFiles = files.filter((file: any) => file.fieldname.startsWith("gallery"));

    // Insert one Gallery document per file
    if (galleryFiles.length > 0) {
        const gallery = await Gallery.insertMany(
            galleryFiles.map((file: any) => ({
                cardId: cardId,
                imageUrl: file.filename
            }))
        );
        return gallery;
    }
}

// find Card
export const findCardByIdAndUpdate = async (id: string, profileInfo: object, aboutCompanyInfo: object,
    aboutMeInfo: object, colors: [], clientServices: object, seo: object) => {
    let colorsData = colors;
    if (typeof colors === "string") {
        colorsData = JSON.parse(colors);
    }
    try {
        const cardInfo = await CardInfo.findByIdAndUpdate(id, {
            $set: {
                profileInfo,
                aboutCompanyInfo,
                aboutMeInfo,
                colors: colorsData,
                clientServices,
                seo
            },
        },
            { new: true }
        )
        return cardInfo;
    } catch (error) {
        console.error("Error finding user:", error);
        return null;
    }
}

export const findCardById = async (id: ObjectId) => {
    try {
        return await CardInfo.findById(id)
            .populate("socialMediaLinks")
            .populate("testimonials")
            .populate("gallery")
            .populate("uploadMedia");
    } catch (error) {
        console.error("Error finding user:", error);
        return null;
    }
}

// Get Single Card
export const getCardDetailsById = async (id: string) => {
    return await CardInfo.findById(id)
        .populate("socialMediaLinks")
        .populate("testimonials")
        .populate("gallery")
        .populate("uploadMedia");;
}