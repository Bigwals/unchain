import { ObjectId } from "mongoose";
import { CardInfo } from "../models/cardInfoModel"
import { UploadMedia } from "../models/uploadMediaModel";
import { SocialMedia } from "../models/socialMediaModel";
// import { ISocialMedia, ITestimonials } from "../types/interface";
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

// export const socialMediaDetails = async (
//     cardId: ObjectId,
//     socialMedia: ISocialMedia[],
//     files: Express.Multer.File[]
// ) => {
//     const results = await Promise.all(
//         socialMedia.map(async (sm, index) => {
//             const socialMediaFile = files.find(
//                 (file) => file.fieldname === `socialMedia[${index}][icon]`
//             );

//             const iconFile = socialMediaFile ? socialMediaFile.filename : sm.icon || null;

//             if (sm.id) {
//                 // Update existing record
//                 return await SocialMedia.findByIdAndUpdate(
//                     sm.id,
//                     {
//                         $set: {
//                             cardId,
//                             title: sm.title,
//                             mediaUrl: sm.mediaUrl,
//                             icon: iconFile
//                         },
//                     },
//                     { new: true }
//                 );
//             } else {
//                 // Create new record
//                 return await SocialMedia.create({
//                     cardId,
//                     title: sm.title,
//                     mediaUrl: sm.mediaUrl,
//                     icon: iconFile
//                 });
//             }
//         })
//     );

//     return results;
// };

// export const testimonialDetails = async (
//     cardId: ObjectId,
//     testimonials: ITestimonials[],
//     files: Express.Multer.File[]
// ) => {
//     const results = await Promise.all(
//         testimonials.map(async (testimonial, testimonialIndex) => {
//             // Process image files for nested items
//             const itemsWithImages = testimonial.items?.map((item, itemIndex) => {
//                 const itemFile = files.find(
//                     (file) =>
//                         file.fieldname === `testimonials[${testimonialIndex}][items][${itemIndex}][logoUrl]`
//                 );
//                 return {
//                     ...item,
//                     logoUrl: itemFile ? itemFile.filename : item.logoUrl || null,
//                 };
//             }) || [];

//             if (testimonial.id) {
//                 // Update existing testimonial document
//                 return await Testimonial.findByIdAndUpdate(
//                     testimonial.id,
//                     {
//                         $set: {
//                             cardId,
//                             heading: testimonial.heading || "",
//                             items: itemsWithImages,
//                         },
//                     },
//                     { new: true }
//                 );
//             } else {
//                 // Create new testimonial document
//                 return await Testimonial.create({
//                     cardId,
//                     heading: testimonial.heading || "",
//                     items: itemsWithImages,
//                 });
//             }
//         })
//     );

//     return results;
// };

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
        .populate("socialMedia")
        .populate("testimonials")
        .populate("gallery")
        .populate("accordion")
        .populate("jobs")
        .populate("aboutSections")
        .populate("reviews")
        .populate("mediaicons")
        .populate("uploadMedia");
}

export const getFreeCardDetailsById = async (id: string) => {
    return await CardInfo.findById(id)
        .populate("socialMedia")
        // .populate("testimonials")
        // .populate("gallery")
        // .populate("accordion")
        // .populate("jobs")
        // .populate("aboutSections")
        // .populate("reviews")
        .populate("mediaicons")
        .populate("uploadMedia");
}