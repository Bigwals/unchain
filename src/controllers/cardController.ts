import { Request, Response } from "express"
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { userCards } from "../queries";
import {
    createCardInfo, getCardDetailsById,
    uploadMedia, galleryFiles, findCardByIdAndUpdate,
    findCardById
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

// new
const parseField = (field: any) => {
    try {
        return typeof field === "string" ? JSON.parse(field) : field;
    } catch {
        return field;
    }
};

// helper to set nested value given path tokens
const setNested = (obj: any, tokens: (string | number)[], value: any) => {
    let cur = obj;
    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        const isLast = i === tokens.length - 1;
        if (isLast) {
            cur[t as any] = value;
            return;
        }

        if (cur[t as any] === undefined) {
            // decide if next token is numeric -> array
            const next = tokens[i + 1];
            cur[t as any] = typeof next === "number" ? [] : {};
        }
        cur = cur[t as any];
    }
};

// parse a fieldname like `aboutCompany[items][0][media][path]` or `media.headshot.media.path`
const parseFieldNameToTokens = (fieldname: string): (string | number)[] => {
    // bracket style
    if (fieldname.includes("[")) {
        const tokens: (string | number)[] = [];
        const bracketRegex = /([^\[\]]+)|\[(\d+|[^\]]+)\]/g;
        let m;
        // We'll manually parse: first segment before any [ may contain dots -> split further
        // Simpler approach: convert [] to . and split by .
        const normalized = fieldname.replace(/\]/g, "").replace(/\[/g, ".");
        // remove leading dot if any
        const parts = normalized.split(".").filter(Boolean);
        for (const p of parts) {
            if (/^\d+$/.test(p)) tokens.push(Number(p));
            else tokens.push(p);
        }
        return tokens;
    }

    // dot style
    if (fieldname.includes(".")) {
        return fieldname.split(".").map((p) => (p === "" ? p : /^\d+$/.test(p) ? Number(p) : p));
    }

    // single token
    return [fieldname];
};

export const createCard = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id || null;

        // parse incoming JSON fields (fields are sent as form-data)
        const bodyParsed: any = {};
        // first, parse known fields from req.body
        const fieldsToParse = [
            "cardName",
            "yourInformation",
            "clientServices",
            "styleAndColor",
            "aboutCompany",
            "aboutMe",
            "accordion",
            "jobs",
            "testimonials",
            "reviewsData",
            "gallery",
            "seo",
            "mediaIcon",
            "socialMedia",
            "media",
        ];

        for (const k of fieldsToParse) {
            if (req.body[k] !== undefined) bodyParsed[k] = parseField(req.body[k]);
        }

        // initialize empty objects if missing so setNested can work
        for (const k of fieldsToParse) {
            if (!bodyParsed[k]) {
                // some should be arrays, but leave undefined — we will handle later
                bodyParsed[k] = bodyParsed[k] ?? null;
            }
        }

        // Process uploaded files: for each file, determine its target path in parsed objects
        const files = req.files as Express.Multer.File[] || [];
        const uploadUrl = (filename: string) => `${filename}`;

        // We'll try mapping each file to bodyParsed by interpreting the file.fieldname.
        // The frontend should name file fields consistently. We support common patterns:
        // - media.headshot.media.path
        // - media[headshot][media][path]
        // - aboutCompany[items][0][media][path]
        // - aboutCompany.items.0.media.path
        for (const file of files) {
            const fieldname = file.fieldname;
            const tokens = parseFieldNameToTokens(fieldname);

            // find which root key matches one of our parsed fields
            const root = typeof tokens[0] === "string" ? tokens[0] : null;
            if (root && Object.prototype.hasOwnProperty.call(bodyParsed, root) && bodyParsed[root] == null) {
                // if null, create an object/array to place file pointer
                bodyParsed[root] = {};
            }

            // compute file URL
            const fileUrl = uploadUrl(file.filename);

            // Place the fileUrl at the nested path inside bodyParsed
            try {
                // If root matches one of fields, operate directly on bodyParsed
                if (root && Object.prototype.hasOwnProperty.call(bodyParsed, root)) {
                    const remainingTokens = tokens.slice(1);
                    if (remainingTokens.length === 0) {
                        // direct root replacement
                        bodyParsed[root] = fileUrl;
                    } else {
                        setNested(bodyParsed[root], remainingTokens, fileUrl);
                    }
                } else {
                    // If root isn't a top-level field, also support direct mapping into 'media' or others.
                    // For safety, place at top-level too.
                    setNested(bodyParsed, tokens, fileUrl);
                }
            } catch (err) {
                console.error("Failed to map uploaded file to body:", fieldname, err);
            }
        }

        // now assign parsed variables from bodyParsed (prefer parsed body, fallback to original req.body fields)
        const cardName = bodyParsed.cardName ?? parseField(req.body.cardName);
        const yourInformation = bodyParsed.yourInformation ?? parseField(req.body.yourInformation);
        const clientServices = bodyParsed.clientServices ?? parseField(req.body.clientServices);
        const styleAndColor = bodyParsed.styleAndColor ?? parseField(req.body.styleAndColor);
        const aboutCompany = bodyParsed.aboutCompany ?? parseField(req.body.aboutCompany);
        const aboutMe = bodyParsed.aboutMe ?? parseField(req.body.aboutMe);
        const accordion = bodyParsed.accordion ?? parseField(req.body.accordion);
        const jobs = bodyParsed.jobs ?? parseField(req.body.jobs);
        const testimonials = bodyParsed.testimonials ?? parseField(req.body.testimonials);
        const reviewsData = bodyParsed.reviewsData ?? parseField(req.body.reviewsData);
        const gallery = bodyParsed.gallery ?? parseField(req.body.gallery);
        const seo = bodyParsed.seo ?? parseField(req.body.seo);
        const mediaIcon = bodyParsed.mediaIcon ?? parseField(req.body.mediaIcon);
        const socialMedia = bodyParsed.socialMedia ?? parseField(req.body.socialMedia);
        const media = bodyParsed.media ?? parseField(req.body.media);

        /* ---------------------- CREATE MAIN CARD ---------------------- */
        const cardInfo = await CardInfo.create({
            userId,
            cardName,
            yourInformation: {
                position: yourInformation?.position || "",
                name: yourInformation?.name || "",
                email: yourInformation?.email || "",
                phone: yourInformation?.phone || "",
                personalProfile: yourInformation?.personalProfile || "",
                PaymentLink: yourInformation?.PaymentLink || "",
                calendar: yourInformation?.calendar || yourInformation?.clander || "",
                buttons:
                    yourInformation?.buttons?.map((btn: any) => ({
                        id: btn.id,
                        name: btn.name,
                        link: btn.link || null,
                        type: btn.type,
                    })) || [],
            },
            clientServices: clientServices || {},
            styleAndColor: styleAndColor || {},
            seo: seo || {},
        });

        /* ---------------------- UPLOAD MEDIA (UploadMedia model) ---------------------- */
        // The UploadMedia model stores simple paths per your model. We fill them from parsed media object.
        // if (media) {
        //   await UploadMedia.create({
        //     cardId: cardInfo._id,
        //     position: media.position || "",
        //     headShotImageUrl:
        //       media?.headshot?.type === "image"
        //         ? (media.headshot.media?.path || media.headshot.media?.path || "")
        //         : media.headshot?.youtubeLink || "",
        //     businessLogoUrl: media?.logo?.path || media?.logo || "",
        //     backgroundImageUrl: media?.background?.path || media?.background || "",
        //   });
        // }

        if (media) {
            await UploadMedia.create({
                cardId: cardInfo._id,
                position: media.position || "",
                headshot: {
                    type: media.headshot?.type || "",
                    media: {
                        path: media.headshot?.media?.path || "",
                        relativePath: media.headshot?.media?.relativePath || "",
                        preview: media.headshot?.media?.preview || "",
                    },
                    youtubeLink: media.headshot?.youtubeLink || "",
                },
                logo: {
                    path: media.logo?.path || "",
                    relativePath: media.logo?.relativePath || "",
                    preview: media.logo?.preview || "",
                },
                background: {
                    path: media.background?.path || "",
                    relativePath: media.background?.relativePath || "",
                    preview: media.background?.preview || "",
                },
            });
        }

        /* ---------------------- ABOUT COMPANY ---------------------- */
        if (aboutCompany) {
            await AboutSection.create({
                cardId: cardInfo._id,
                sectionType: "aboutCompany",
                heading: aboutCompany.heading || "",
                position: aboutCompany.position || "",
                items:
                    (aboutCompany.items || []).map((item: any) => ({
                        id: item.id,
                        title: item.title,
                        description: item.description,
                        type: item.type,
                        media: item.media ? { path: item.media.path || item.media, relativePath: item.media?.relativePath, preview: item.media?.preview } : undefined,
                        youtubeLink: item.youtubeLink || "",
                        flip: item.flip || false,
                    })) || [],
            });
        }

        /* ---------------------- ABOUT ME ---------------------- */
        if (aboutMe) {
            await AboutSection.create({
                cardId: cardInfo._id,
                sectionType: "aboutMe",
                heading: aboutMe.heading || "",
                position: aboutMe.position || "",
                items:
                    (aboutMe.items || []).map((item: any) => ({
                        id: item.id,
                        title: item.title,
                        description: item.description,
                        type: item.type,
                        media: item.media ? { path: item.media.path || item.media, relativePath: item.media?.relativePath, preview: item.media?.preview } : undefined,
                        youtubeLink: item.youtubeLink || "",
                        flip: item.flip || false,
                    })) || [],
            });
        }

        /* ---------------------- ACCORDION ---------------------- */
        if (accordion) {
            await Accordion.create({
                cardId: cardInfo._id,
                heading: accordion.heading || "",
                position: accordion.position || "",
                items: (accordion.items || []).map((it: any) => ({
                    id: it.id,
                    question: it.question,
                    answer: it.answer,
                })),
            });
        }

        /* ---------------------- JOBS ---------------------- */
        if (jobs) {
            await Job.create({
                cardId: cardInfo._id,
                heading: jobs.heading || "",
                position: jobs.position || "",
                items:
                    (jobs.items || []).map((item: any) => ({
                        id: item.id,
                        jobTitle: item.jobTitle || item.title,
                        shortDescription: item.shortDescription,
                        longDescription: item.longDescription,
                        fillingDeadline: item.filingDeadline || item.fillingDeadline || null,
                        salary: item.salary,
                        requirements: item.requirements || item.qualification,
                        selectMediaType: item.type,
                        media: item.media ? { path: item.media.path || item.media, relativePath: item.media?.relativePath, preview: item.media?.preview } : undefined,
                        contactRecruiterLink: item.contactRecruiterLink,
                        applyNowLink: item.applyNowLink,
                    })) || [],
            });
        }

        /* ---------------------- TESTIMONIALS ---------------------- */
        if (testimonials) {
            await Testimonial.create({
                cardId: cardInfo._id,
                heading: testimonials.heading || "",
                position: testimonials.position || "",
                items:
                    (testimonials.items || []).map((item: any) => ({
                        id: item.id,
                        title: item.title || item.name,
                        description: item.description,
                        company: item.company,
                        websiteLink: item.websiteLink,
                        resumeLink: item.resumeLink,
                        preparationLink: item.preparationLink,
                        downloadLink: item.downloadLink,
                        takeExamLink: item.takeExamLink || item.examLink,
                        logo: item.logo ? { path: item.logo.path || item.logo, relativePath: item.logo?.relativePath, preview: item.logo?.preview } : undefined,
                    })) || [],
            });
        }

        /* ---------------------- REVIEWS ---------------------- */
        if (reviewsData && Array.isArray(reviewsData.reviews) && reviewsData.reviews.length) {
            await Review.create({
                cardId: cardInfo._id,
                position: reviewsData.placeId || "",
                placeId: reviewsData.placeId || "",
                totalReviews: reviewsData.totalReviews || reviewsData.reviews.length,
                reviews: (reviewsData.reviews || []).map((r: any) => ({
                    author: {
                        name: r.author?.name,
                        profileUrl: r.author?.profileUrl,
                        photo: r.author?.photo,
                    },
                    rating: r.rating,
                    time: r.time ? new Date(r.time) : undefined,
                    relativeTime: r.relativeTime,
                    reviewText: r.reviewText,
                    reviewUrl: r.reviewUrl,
                })),
            });
        }

        /* ---------------------- GALLERY ---------------------- */
        if (gallery) {
            await Gallery.create({
                cardId: cardInfo._id,
                heading: gallery.heading || gallery.sectionTitle || "",
                position: gallery.position || "",
                items:
                    (gallery.items || []).map((g: any) => ({
                        id: g.id,
                        title: g.title,
                        description: g.description,
                        media: g.media ? { path: g.media.path || g.media, relativePath: g.media?.relativePath, preview: g.media?.preview } : undefined,
                    })) || [],
            });
        }

        /* ---------------------- MEDIA ICONS ---------------------- */
        if (Array.isArray(mediaIcon) && mediaIcon.length) {
            await Promise.all(
                mediaIcon.map((icon: any) =>
                    MediaIcon.create({
                        cardId: cardInfo._id,
                        id: icon.id,
                        name: icon.name,
                        link: icon.link,
                        iconComponent: icon.iconComponent,
                        position: icon.position,
                    })
                )
            );
        }

        /* ---------------------- SOCIAL MEDIA ---------------------- */
        if (Array.isArray(socialMedia) && socialMedia.length) {
            await Promise.all(
                socialMedia.map((sm: any) =>
                    SocialMedia.create({
                        cardId: cardInfo._id,
                        id: sm.id,
                        title: sm.title,
                        url: sm.url || sm.mediaUrl || sm.mediaUrl,
                        icon: sm.icon,
                        position: sm.position,
                    })
                )
            );
        }

        /* ---------------------- RESPONSE ---------------------- */
        return res.status(201).json({
            message: "Card created successfully",
            cardId: cardInfo,
        });
    } catch (error: any) {
        console.error("❌ Error in createCard:", error);
        return res.status(500).json({
            message: "Internal Server Error",
            error: error.message,
        });
    }
};

// old
// export const createCard = async (req: Request, res: Response) => {
//     try {
//         const userId = (req as any).user?.id;
//         const files = (req as any).files || [];

//         /* ---------------------- Helper: Safe JSON Parse ---------------------- */
//         const parseField = (field: any) => {
//             try {
//                 return typeof field === "string" ? JSON.parse(field) : field;
//             } catch {
//                 return field;
//             }
//         };

//         /* ---------------------- Parse All JSON Fields ---------------------- */
//         const yourInformation = parseField(req.body.yourInformation);
//         const cardName = parseField(req.body.cardName);
//         const clientServices = parseField(req.body.clientServices);
//         const styleAndColor = parseField(req.body.styleAndColor);
//         const aboutCompany = parseField(req.body.aboutCompany);
//         const aboutMe = parseField(req.body.aboutMe);
//         const accordion = parseField(req.body.accordion);
//         const jobs = parseField(req.body.jobs);
//         const testimonials = parseField(req.body.testimonials);
//         const review = parseField(req.body.review);
//         const gallery = parseField(req.body.gallery);
//         let seo = parseField(req.body.seo);
//         const mediaIcon = parseField(req.body.mediaIcon);
//         const socialMedia = parseField(req.body.socialMedia);
//         const media = parseField(req.body.media);
//         // return res.json({seo})

//         // let seo = null;
//         // if (typeof seo === "string") {
//         //     try {
//         //         seo = JSON.parse(seo);
//         //     } catch (err) {
//         //         return res.status(400).json({ message: "Invalid JSON format in seo field" });
//         //     }
//         // }

//         // return res.json({ files: files })

//         /* ---------------------- Attach Uploaded File URLs ---------------------- */
//         const getFileUrl = (filename: string) => `${filename}`;

//         for (const file of files as Express.Multer.File[]) {
//             const { fieldname, filename } = file;
//             const fileUrl = getFileUrl(filename);

//             // 🔹 Media (headshot, logo, background)
//             if (fieldname === "media[headShotImageUrl][mediaUrl]") {
//                 media.headShotImageUrl = {
//                     mediaType: media?.headShotImageUrl?.mediaType || "image",
//                     mediaUrl: fileUrl,
//                 };
//             } else if (fieldname === "media[businessLogoUrl]") {
//                 media.businessLogoUrl = fileUrl;
//             } else if (fieldname === "media[backgroundImageUrl]") {
//                 media.backgroundImageUrl = fileUrl;
//             }

//             // 🔹 AboutCompany media
//             if (fieldname.includes("aboutCompany")) {
//                 const match = fieldname.match(/aboutCompany\[items]\[(\d+)]\[mediaUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (aboutCompany?.items?.[index]) {
//                         aboutCompany.items[index].mediaUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 AboutMe media
//             if (fieldname.includes("aboutMe")) {
//                 const match = fieldname.match(/aboutMe\[items]\[(\d+)]\[mediaUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (aboutMe?.items?.[index]) {
//                         aboutMe.items[index].mediaUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 Gallery media
//             if (fieldname.includes("gallery")) {
//                 const match = fieldname.match(/gallery\[items]\[(\d+)]\[mediaUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (gallery?.items?.[index]) {
//                         gallery.items[index].mediaUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 Testimonials logo
//             if (fieldname.includes("testimonials")) {
//                 const match = fieldname.match(/testimonials\[items]\[(\d+)]\[logoUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (testimonials?.items?.[index]) {
//                         testimonials.items[index].logoUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 Social Media icon
//             if (fieldname.includes("socialMedia")) {
//                 const match = fieldname.match(/socialMedia\[(\d+)]\[icon]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (socialMedia?.[index]) {
//                         socialMedia[index].icon = fileUrl;
//                     }
//                 }
//             }
//         }

//         /* ---------------------- CREATE MAIN CARD ---------------------- */
//         const cardInfo = await CardInfo.create({
//             userId,
//             cardName,
//             yourInformation: {
//                 name: yourInformation?.name,
//                 email: yourInformation?.email,
//                 position: yourInformation?.position,
//                 buttons:
//                     yourInformation?.buttons?.map((btn: any) => ({
//                         name: btn.name,
//                         link: btn.link || null,
//                         type: btn.type,
//                     })) || [],
//             },
//             clientServices: clientServices || {},
//             styleAndColor: styleAndColor || {},
//             seo: seo || {},
//         });

//         /* ---------------------- UPLOAD MEDIA ---------------------- */
//         await UploadMedia.create({
//             cardId: cardInfo._id,
//             position: media.position,
//             headShotImageUrl: {
//                 mediaType: media?.headShotImageUrl?.mediaType || null,
//                 mediaUrl: media?.headShotImageUrl?.mediaUrl || null,
//             },
//             businessLogoUrl: media?.businessLogoUrl || null,
//             backgroundImageUrl: media?.backgroundImageUrl || null,
//         });

//         /* ---------------------- ABOUT COMPANY ---------------------- */
//         if (aboutCompany) {
//             await AboutSection.create({
//                 cardId: cardInfo._id,
//                 sectionType: "aboutCompany",
//                 heading: aboutCompany.heading,
//                 position: aboutCompany.position,
//                 items: aboutCompany.items?.map((item: any) => ({
//                     name: item.name,
//                     description: item.description,
//                     mediaType: item.mediaType,
//                     mediaUrl: item.mediaUrl,
//                 })),
//             });
//         }

//         /* ---------------------- ABOUT ME ---------------------- */
//         if (aboutMe) {
//             await AboutSection.create({
//                 cardId: cardInfo._id,
//                 sectionType: "aboutMe",
//                 heading: aboutMe.heading,
//                 position: aboutMe.position,
//                 items: aboutMe.items?.map((item: any) => ({
//                     name: item.name,
//                     description: item.description,
//                     mediaType: item.mediaType,
//                     mediaUrl: item.mediaUrl,
//                 })),
//             });
//         }

//         /* ---------------------- ACCORDION ---------------------- */
//         if (accordion) {
//             await Accordion.create({
//                 cardId: cardInfo._id,
//                 heading: accordion.heading,
//                 position: accordion.position,
//                 items: accordion.items?.map((item: any) => ({
//                     question: item.question,
//                     answer: item.answer,
//                 })),
//             });
//         }

//         /* ---------------------- JOBS ---------------------- */
//         if (jobs) {
//             await Job.create({
//                 cardId: cardInfo._id,
//                 heading: jobs.heading,
//                 position: jobs.position,
//                 items: jobs.items?.map((item: any) => ({
//                     title: item.title,
//                     shortDescription: item.shortDescription,
//                     longDescription: item.longDescription,
//                     selectMediaType: item.selectMediaType,
//                     mediaUrl: item.mediaUrl,
//                     fillingDeadline: item.fillingDeadline,
//                     salary: item.salary,
//                     qualification: item.qualification,
//                     contactRecruiterLink: item.contactRecruiterLink,
//                     applyNowLink: item.applyNowLink,
//                 })),
//             });
//         }

//         /* ---------------------- TESTIMONIALS ---------------------- */
//         if (testimonials) {
//             await Testimonial.create({
//                 cardId: cardInfo._id,
//                 heading: testimonials.heading || "",
//                 position: testimonials.position || "",
//                 items: testimonials.items?.map((item: any) => ({
//                     name: item.name,
//                     company: item.company,
//                     description: item.description,
//                     logoUrl: item.logoUrl || null,
//                     websiteLink: item.websiteLink,
//                     resumeLink: item.resumeLink,
//                     preparationLink: item.preparationLink,
//                     downloadLink: item.downloadLink,
//                     examLink: item.examLink,
//                 })) || [],
//             });
//         }

//         /* ---------------------- REVIEWS ---------------------- */
//         if (Array.isArray(review) && review.length) {
//             await Promise.all(
//                 review.map((r: any) =>
//                     Review.create({
//                         cardId: cardInfo._id,
//                         name: r.name,
//                         comment: r.comment,
//                         rating: r.rating,
//                         position: r.position,
//                     })
//                 )
//             );
//         }

//         /* ---------------------- GALLERY ---------------------- */
//         if (gallery) {
//             await Gallery.create({
//                 cardId: cardInfo._id,
//                 sectionTitle: gallery.sectionTitle,
//                 position: gallery.position,
//                 items: gallery.items?.map((g: any) => ({
//                     title: g.title,
//                     description: g.description,
//                     mediaUrl: g.mediaUrl,
//                 })),
//             });
//         }

//         /* ---------------------- MEDIA ICONS ---------------------- */
//         if (Array.isArray(mediaIcon) && mediaIcon.length) {
//             await Promise.all(
//                 mediaIcon.map((icon: any) =>
//                     MediaIcon.create({
//                         cardId: cardInfo._id,
//                         name: icon.name,
//                         link: icon.link,
//                         iconComponent: icon.iconComponent,
//                         position: icon.position,
//                     })
//                 )
//             );
//         }

//         /* ---------------------- SOCIAL MEDIA ---------------------- */
//         if (Array.isArray(socialMedia) && socialMedia.length) {
//             await Promise.all(
//                 socialMedia.map((sm: any) =>
//                     SocialMedia.create({
//                         cardId: cardInfo._id,
//                         title: sm.title,
//                         mediaUrl: sm.mediaUrl,
//                         icon: sm.icon,
//                         position: sm.position,
//                     })
//                 )
//             );
//         }

//         /* ---------------------- RESPONSE ---------------------- */
//         return res.status(StatusCode.CREATED).json({
//             message: "Card created successfully",
//             cardId: cardInfo._id,
//         });
//     } catch (error: any) {
//         console.error("❌ Error in createCard:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message,
//         });
//     }
// };

// old
// export const updateCard = async (req: Request, res: Response) => {
//     try {
//         const userId = (req as any).user.id;
//         const files = (req as any).files || [];

//         // ✅ Parse safely for JSON form-data fields
//         const parseField = (field: any) => {
//             try {
//                 return typeof field === "string" ? JSON.parse(field) : field;
//             } catch {
//                 return field;
//             }
//         };

//         const {
//             cardId
//         } = req.body;

//         if (!cardId) {
//             return res.status(StatusCode.BAD_REQUEST).json({ message: "cardId is required" });
//         }

//         // ✅ Parse all nested fields from form-data
//         const yourInformation = parseField(req.body.yourInformation);
//         const clientServices = parseField(req.body.clientServices);
//         const styleAndColor = parseField(req.body.styleAndColor);
//         const aboutCompany = parseField(req.body.aboutCompany);
//         const aboutMe = parseField(req.body.aboutMe);
//         const accordion = parseField(req.body.accordion);
//         const jobs = parseField(req.body.jobs);
//         const testimonials = parseField(req.body.testimonials);
//         const review = parseField(req.body.review);
//         const gallery = parseField(req.body.gallery);
//         let seo = JSON.parse(req.body.seo);
//         const mediaIcon = parseField(req.body.mediaIcon);
//         const socialMedia = parseField(req.body.socialMedia);
//         const media = parseField(req.body.media);

//         // if (typeof seo === "string") seo = JSON.parse(seo);

//         // ✅ If seo is a stringified JSON, parse it
//         if (typeof seo === "string") {
//             try {
//                 seo = JSON.parse(seo);
//             } catch (err) {
//                 return res.status(400).json({ message: "Invalid JSON format in seo field" });
//             }
//         }
//         // return res.json({ seo: seo });

//         const getFileUrl = (filename: string) => `${filename}`;

//         for (const file of files as Express.Multer.File[]) {
//             const { fieldname, filename } = file;
//             const fileUrl = getFileUrl(filename);

//             // 🔹 Media (headshot, logo, background)
//             if (fieldname === "media[headShotImageUrl][mediaUrl]") {
//                 media.headShotImageUrl = {
//                     mediaType: media?.headShotImageUrl?.mediaType || "image",
//                     mediaUrl: fileUrl,
//                 };
//             } else if (fieldname === "media[businessLogoUrl]") {
//                 media.businessLogoUrl = fileUrl;
//             } else if (fieldname === "media[backgroundImageUrl]") {
//                 media.backgroundImageUrl = fileUrl;
//             }

//             // 🔹 AboutCompany media
//             if (fieldname.includes("aboutCompany")) {
//                 const match = fieldname.match(/aboutCompany\[items]\[(\d+)]\[mediaUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (aboutCompany?.items?.[index]) {
//                         aboutCompany.items[index].mediaUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 AboutMe media
//             if (fieldname.includes("aboutMe")) {
//                 const match = fieldname.match(/aboutMe\[items]\[(\d+)]\[mediaUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (aboutMe?.items?.[index]) {
//                         aboutMe.items[index].mediaUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 Gallery media
//             if (fieldname.includes("gallery")) {
//                 const match = fieldname.match(/gallery\[items]\[(\d+)]\[mediaUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (gallery?.items?.[index]) {
//                         gallery.items[index].mediaUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 Testimonials logo
//             if (fieldname.includes("testimonials")) {
//                 const match = fieldname.match(/testimonials\[items]\[(\d+)]\[logoUrl]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (testimonials?.items?.[index]) {
//                         testimonials.items[index].logoUrl = fileUrl;
//                     }
//                 }
//             }

//             // 🔹 Social Media icon
//             if (fieldname.includes("socialMedia")) {
//                 const match = fieldname.match(/socialMedia\[(\d+)]\[icon]/);
//                 if (match) {
//                     const index = parseInt(match[1]);
//                     if (socialMedia?.[index]) {
//                         socialMedia[index].icon = fileUrl;
//                     }
//                 }
//             }
//         }

//         /* ----------------------------------------------------------
//            🧩 UPDATE MAIN CARD INFO
//         ---------------------------------------------------------- */
//         const existingCard = await CardInfo.findById(cardId);
//         if (!existingCard) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: "Card not found" });
//         }

//         if(existingCard){
//             existingCard.cardName = req.body.cardName
//         }

//         // Merge updated fields with existing
//         if (yourInformation) {
//             existingCard.yourInformation = {
//                 ...existingCard.yourInformation,
//                 ...yourInformation,
//                 buttons: yourInformation?.buttons?.map((btn: any) => ({
//                     name: btn.name,
//                     link: btn.link || null,
//                     type: btn.type,
//                 })) || existingCard.yourInformation?.buttons || [],
//             };
//         }

//         if (clientServices) existingCard.clientServices = { ...existingCard.clientServices, ...clientServices };
//         if (styleAndColor) existingCard.styleAndColor = { ...existingCard.styleAndColor, ...styleAndColor };
//         if (seo) existingCard.seo = { ...existingCard.seo, ...seo };

//         await existingCard.save();

//         // /* ----------------------------------------------------------
//         //    🖼️ UPDATE UPLOAD MEDIA
//         // ---------------------------------------------------------- */
//         const uploadMediaRecord = await UploadMedia.findOne({ cardId });
//         if (uploadMediaRecord) {
//             uploadMediaRecord.headShotImageUrl = media?.headShotImageUrl
//                 ? {
//                     mediaType: media.headShotImageUrl.mediaType,
//                     mediaUrl: media.headShotImageUrl.mediaUrl
//                 }
//                 : uploadMediaRecord.headShotImageUrl;

//             uploadMediaRecord.businessLogoUrl = media?.businessLogoUrl || uploadMediaRecord.businessLogoUrl;
//             uploadMediaRecord.backgroundImageUrl = media?.backgroundImageUrl || uploadMediaRecord.backgroundImageUrl;

//             await uploadMediaRecord.save();
//         }

//         // /* ----------------------------------------------------------
//         //    🏢 UPDATE ABOUT COMPANY / ABOUT ME
//         // ---------------------------------------------------------- */
//         if (aboutCompany) {
//             await AboutSection.findOneAndUpdate(
//                 { cardId, sectionType: "aboutCompany" },
//                 {
//                     $set: {
//                         heading: aboutCompany.heading,
//                         items: aboutCompany.items?.map((item: any) => ({
//                             name: item.name,
//                             description: item.description,
//                             mediaType: item.mediaType,
//                             mediaUrl: item.mediaUrl,
//                         })),
//                     },
//                 },
//                 { upsert: true, new: true }
//             );
//         }

//         if (aboutMe) {
//             await AboutSection.findOneAndUpdate(
//                 { cardId, sectionType: "aboutMe" },
//                 {
//                     $set: {
//                         heading: aboutMe.heading,
//                         items: aboutMe.items?.map((item: any) => ({
//                             name: item.name,
//                             description: item.description,
//                             mediaType: item.mediaType,
//                             mediaUrl: item.mediaUrl,
//                         })),
//                     },
//                 },
//                 { upsert: true, new: true }
//             );
//         }

//         // /* ----------------------------------------------------------
//         //    📂 UPDATE ACCORDION
//         // ---------------------------------------------------------- */
//         if (accordion) {
//             await Accordion.findOneAndUpdate(
//                 { cardId },
//                 {
//                     $set: {
//                         heading: accordion.heading,
//                         items: accordion.items?.map((item: any) => ({
//                             question: item.question,
//                             answer: item.answer,
//                         })),
//                     },
//                 },
//                 { upsert: true, new: true }
//             );
//         }

//         // /* ----------------------------------------------------------
//         //    💼 UPDATE JOBS
//         // ---------------------------------------------------------- */
//         if (jobs) {
//             await Job.findOneAndUpdate(
//                 { cardId },
//                 {
//                     $set: {
//                         heading: jobs.heading,
//                         items: jobs.items?.map((item: any) => ({
//                             title: item.title,
//                             shortDescription: item.shortDescription,
//                             longDescription: item.longDescription,
//                             selectMediaType: item.selectMediaType,
//                             mediaUrl: item.mediaUrl,
//                             fillingDeadline: item.fillingDeadline,
//                             salary: item.salary,
//                             qualification: item.qualification,
//                             contactRecruiterLink: item.contactRecruiterLink,
//                             applyNowLink: item.applyNowLink,
//                         })),
//                     },
//                 },
//                 { upsert: true, new: true }
//             );
//         }

//         // /* ----------------------------------------------------------
//         //    💬 UPDATE TESTIMONIALS
//         // ---------------------------------------------------------- */
//         if (Array.isArray(testimonials) && testimonials.length) {
//             await Promise.all(
//                 testimonials.map((t) =>
//                     Testimonial.findOneAndUpdate(
//                         { cardId },
//                         {
//                             $set: {
//                                 heading: t.heading || "",
//                                 items: t.items?.map((item: any) => ({
//                                     name: item.name,
//                                     company: item.company,
//                                     description: item.description,
//                                     logoUrl: item.logoUrl || null,
//                                     websiteLink: item.websiteLink,
//                                     resumeLink: item.resumeLink,
//                                     preparationLink: item.preparationLink,
//                                     downloadLink: item.downloadLink,
//                                     examLink: item.examLink,
//                                 })) || [],
//                             },
//                         },
//                         { upsert: true, new: true }
//                     )
//                 )
//             );
//         }

//         // /* ----------------------------------------------------------
//         //    ⭐ UPDATE REVIEWS
//         // ---------------------------------------------------------- */
//         if (Array.isArray(review) && review.length) {
//             await Promise.all(
//                 review.map((r: any) =>
//                     Review.findOneAndUpdate(
//                         { cardId, name: r.name },
//                         { $set: { comment: r.comment, rating: r.rating } },
//                         { upsert: true, new: true }
//                     )
//                 )
//             );
//         }

//         // /* ----------------------------------------------------------
//         //    🖼️ UPDATE GALLERY
//         // ---------------------------------------------------------- */
//         if (gallery) {
//             await Gallery.findOneAndUpdate(
//                 { cardId },
//                 {
//                     $set: {
//                         sectionTitle: gallery.sectionTitle,
//                         items: gallery.items?.map((g: any) => ({
//                             title: g.title,
//                             description: g.description,
//                             mediaUrl: g.mediaUrl,
//                         })),
//                     },
//                 },
//                 { upsert: true, new: true }
//             );
//         }

//         // /* ----------------------------------------------------------
//         //    🔗 UPDATE MEDIA ICONS & SOCIAL MEDIA
//         // ---------------------------------------------------------- */
//         if (Array.isArray(mediaIcon) && mediaIcon.length) {
//             await Promise.all(
//                 mediaIcon.map((icon: any) =>
//                     MediaIcon.findOneAndUpdate(
//                         { cardId, name: icon.name },
//                         {
//                             $set: {
//                                 link: icon.link,
//                                 iconComponent: icon.iconComponent,
//                             },
//                         },
//                         { upsert: true, new: true }
//                     )
//                 )
//             );
//         }

//         if (Array.isArray(socialMedia) && socialMedia.length) {
//             await Promise.all(
//                 socialMedia.map((sm: any) =>
//                     SocialMedia.findOneAndUpdate(
//                         { cardId },
//                         {
//                             $set: {
//                                 title: sm.title,
//                                 mediaUrl: sm.mediaUrl,
//                                 icon: sm.icon,
//                             },
//                         },
//                         { upsert: true, new: true }
//                     )
//                 )
//             );
//         }

//         // /* ----------------------------------------------------------
//         //    ✅ SUCCESS
//         // ---------------------------------------------------------- */
//         return res.status(StatusCode.OK).json({
//             message: "Card updated successfully",
//             cardId,
//         });
//     } catch (error: any) {
//         console.error("❌ Error in updateCard:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//             error: error.message,
//         });
//     }
// };

export const updateCard = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user?.id;
        const files = (req as any).files || [];

        /* ---------------------- Helper: Safe JSON Parse ---------------------- */
        const parseField = (field: any) => {
            try {
                return typeof field === "string" ? JSON.parse(field) : field;
            } catch {
                return field;
            }
        };

        /* ---------------------- Parse All JSON Fields ---------------------- */
        const { cardId } = req.body;
        if (!cardId) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: "cardId is required" });
        }

        const cardName = parseField(req.body.cardName);
        const yourInformation = parseField(req.body.yourInformation);
        const clientServices = parseField(req.body.clientServices);
        const styleAndColor = parseField(req.body.styleAndColor);
        const aboutCompany = parseField(req.body.aboutCompany);
        const aboutMe = parseField(req.body.aboutMe);
        const accordion = parseField(req.body.accordion);
        const jobs = parseField(req.body.jobs);
        const testimonials = parseField(req.body.testimonials);
        const review = parseField(req.body.review);
        const gallery = parseField(req.body.gallery);
        let seo = parseField(req.body.seo);
        const mediaIcon = parseField(req.body.mediaIcon);
        const socialMedia = parseField(req.body.socialMedia);
        const media = parseField(req.body.media);

        /* ---------------------- Attach Uploaded File URLs ---------------------- */
        const getFileUrl = (filename: string) => `${filename}`;

        for (const file of files as Express.Multer.File[]) {
            const { fieldname, filename } = file;
            const fileUrl = getFileUrl(filename);

            // 🔹 Media (headshot, logo, background)
            if (fieldname === "media[headShotImageUrl][mediaUrl]") {
                media.headShotImageUrl = {
                    mediaType: media?.headShotImageUrl?.mediaType || "image",
                    mediaUrl: fileUrl,
                };
            } else if (fieldname === "media[businessLogoUrl]") {
                media.businessLogoUrl = fileUrl;
            } else if (fieldname === "media[backgroundImageUrl]") {
                media.backgroundImageUrl = fileUrl;
            }

            // 🔹 AboutCompany media
            if (fieldname.includes("aboutCompany")) {
                const match = fieldname.match(/aboutCompany\[items]\[(\d+)]\[mediaUrl]/);
                if (match) {
                    const index = parseInt(match[1]);
                    if (aboutCompany?.items?.[index]) {
                        aboutCompany.items[index].mediaUrl = fileUrl;
                    }
                }
            }

            // 🔹 AboutMe media
            if (fieldname.includes("aboutMe")) {
                const match = fieldname.match(/aboutMe\[items]\[(\d+)]\[mediaUrl]/);
                if (match) {
                    const index = parseInt(match[1]);
                    if (aboutMe?.items?.[index]) {
                        aboutMe.items[index].mediaUrl = fileUrl;
                    }
                }
            }

            // 🔹 Gallery media
            if (fieldname.includes("gallery")) {
                const match = fieldname.match(/gallery\[items]\[(\d+)]\[mediaUrl]/);
                if (match) {
                    const index = parseInt(match[1]);
                    if (gallery?.items?.[index]) {
                        gallery.items[index].mediaUrl = fileUrl;
                    }
                }
            }

            // 🔹 Testimonials logo
            if (fieldname.includes("testimonials")) {
                const match = fieldname.match(/testimonials\[items]\[(\d+)]\[logoUrl]/);
                if (match) {
                    const index = parseInt(match[1]);
                    if (testimonials?.items?.[index]) {
                        testimonials.items[index].logoUrl = fileUrl;
                    }
                }
            }

            // 🔹 Social Media icon
            if (fieldname.includes("socialMedia")) {
                const match = fieldname.match(/socialMedia\[(\d+)]\[icon]/);
                if (match) {
                    const index = parseInt(match[1]);
                    if (socialMedia?.[index]) {
                        socialMedia[index].icon = fileUrl;
                    }
                }
            }
        }

        /* ---------------------- FIND EXISTING CARD ---------------------- */
        const existingCard = await CardInfo.findById(cardId);
        if (!existingCard) {
            return res.status(StatusCode.NOT_FOUND).json({ message: "Card not found" });
        }

        /* ---------------------- UPDATE MAIN CARD ---------------------- */
        existingCard.cardName = cardName || existingCard.cardName;

        if (yourInformation) {
            existingCard.yourInformation = {
                ...existingCard.yourInformation,
                ...yourInformation,
                buttons:
                    yourInformation?.buttons?.map((btn: any) => ({
                        name: btn.name,
                        link: btn.link || null,
                        type: btn.type,
                    })) || existingCard.yourInformation?.buttons || [],
            };
        }

        if (clientServices) existingCard.clientServices = { ...existingCard.clientServices, ...clientServices };
        if (styleAndColor) existingCard.styleAndColor = { ...existingCard.styleAndColor, ...styleAndColor };
        if (seo) existingCard.seo = { ...existingCard.seo, ...seo };

        await existingCard.save();

        /* ---------------------- UPDATE UPLOAD MEDIA ---------------------- */
        const uploadMediaRecord = await UploadMedia.findOne({ cardId });
        // if (uploadMediaRecord) {
        //     uploadMediaRecord.position = media?.position || uploadMediaRecord.position;
        //     uploadMediaRecord.headShotImageUrl = media?.headShotImageUrl || uploadMediaRecord.headShotImageUrl;
        //     uploadMediaRecord.businessLogoUrl = media?.businessLogoUrl || uploadMediaRecord.businessLogoUrl;
        //     uploadMediaRecord.backgroundImageUrl = media?.backgroundImageUrl || uploadMediaRecord.backgroundImageUrl;
        //     await uploadMediaRecord.save();
        // }

        /* ---------------------- ABOUT COMPANY ---------------------- */
        if (aboutCompany) {
            await AboutSection.findOneAndUpdate(
                { cardId, sectionType: "aboutCompany" },
                {
                    $set: {
                        heading: aboutCompany.heading,
                        position: aboutCompany.position,
                        items: aboutCompany.items?.map((item: any) => ({
                            name: item.name,
                            description: item.description,
                            mediaType: item.mediaType,
                            mediaUrl: item.mediaUrl,
                        })),
                    },
                },
                { upsert: true, new: true }
            );
        }

        /* ---------------------- ABOUT ME ---------------------- */
        if (aboutMe) {
            await AboutSection.findOneAndUpdate(
                { cardId, sectionType: "aboutMe" },
                {
                    $set: {
                        heading: aboutMe.heading,
                        position: aboutMe.position,
                        items: aboutMe.items?.map((item: any) => ({
                            name: item.name,
                            description: item.description,
                            mediaType: item.mediaType,
                            mediaUrl: item.mediaUrl,
                        })),
                    },
                },
                { upsert: true, new: true }
            );
        }

        /* ---------------------- ACCORDION ---------------------- */
        if (accordion) {
            await Accordion.findOneAndUpdate(
                { cardId },
                {
                    $set: {
                        heading: accordion.heading,
                        position: accordion.position,
                        items: accordion.items?.map((item: any) => ({
                            question: item.question,
                            answer: item.answer,
                        })),
                    },
                },
                { upsert: true, new: true }
            );
        }

        /* ---------------------- JOBS ---------------------- */
        if (jobs) {
            await Job.findOneAndUpdate(
                { cardId },
                {
                    $set: {
                        heading: jobs.heading,
                        position: jobs.position,
                        items: jobs.items?.map((item: any) => ({
                            title: item.title,
                            shortDescription: item.shortDescription,
                            longDescription: item.longDescription,
                            selectMediaType: item.selectMediaType,
                            mediaUrl: item.mediaUrl,
                            fillingDeadline: item.fillingDeadline,
                            salary: item.salary,
                            qualification: item.qualification,
                            contactRecruiterLink: item.contactRecruiterLink,
                            applyNowLink: item.applyNowLink,
                        })),
                    },
                },
                { upsert: true, new: true }
            );
        }

        /* ---------------------- TESTIMONIALS ---------------------- */
        if (testimonials) {
            await Testimonial.findOneAndUpdate(
                { cardId },
                {
                    $set: {
                        heading: testimonials.heading,
                        position: testimonials.position,
                        items: testimonials.items?.map((item: any) => ({
                            name: item.name,
                            company: item.company,
                            description: item.description,
                            logoUrl: item.logoUrl || null,
                            websiteLink: item.websiteLink,
                            resumeLink: item.resumeLink,
                            preparationLink: item.preparationLink,
                            downloadLink: item.downloadLink,
                            examLink: item.examLink,
                        })),
                    },
                },
                { upsert: true, new: true }
            );
        }

        /* ---------------------- REVIEWS ---------------------- */
        if (Array.isArray(review) && review.length) {
            await Promise.all(
                review.map((r: any) =>
                    Review.findOneAndUpdate(
                        { cardId, name: r.name },
                        { $set: { comment: r.comment, rating: r.rating, position: r.position } },
                        { upsert: true, new: true }
                    )
                )
            );
        }

        /* ---------------------- GALLERY ---------------------- */
        if (gallery) {
            await Gallery.findOneAndUpdate(
                { cardId },
                {
                    $set: {
                        sectionTitle: gallery.sectionTitle,
                        position: gallery.position,
                        items: gallery.items?.map((g: any) => ({
                            title: g.title,
                            description: g.description,
                            mediaUrl: g.mediaUrl,
                        })),
                    },
                },
                { upsert: true, new: true }
            );
        }

        /* ---------------------- MEDIA ICONS ---------------------- */
        if (Array.isArray(mediaIcon) && mediaIcon.length) {
            await Promise.all(
                mediaIcon.map((icon: any) =>
                    MediaIcon.findOneAndUpdate(
                        { cardId, name: icon.name },
                        {
                            $set: {
                                link: icon.link,
                                iconComponent: icon.iconComponent,
                                position: icon.position,
                            },
                        },
                        { upsert: true, new: true }
                    )
                )
            );
        }

        /* ---------------------- SOCIAL MEDIA ---------------------- */
        if (Array.isArray(socialMedia) && socialMedia.length) {
            await Promise.all(
                socialMedia.map((sm: any) =>
                    SocialMedia.findOneAndUpdate(
                        { cardId },
                        {
                            $set: {
                                title: sm.title,
                                mediaUrl: sm.mediaUrl,
                                icon: sm.icon,
                                position: sm.position,
                            },
                        },
                        { upsert: true, new: true }
                    )
                )
            );
        }

        /* ---------------------- RESPONSE ---------------------- */
        return res.status(StatusCode.OK).json({
            message: "Card updated successfully",
            cardId,
        });
    } catch (error: any) {
        console.error("❌ Error in updateCard:", error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message,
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

// new
export const viewCard = async (req: Request, res: Response) => {
    try {
        const cardId = req.query.id as string;
        const id = req.query.userId;

        if (!cardId) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: "Card ID is required" });
        }

        // Get card details
        const card = await getCardDetailsById(cardId);
        if (!card) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }

        // 🪵 Debug logs
        console.log("Decoded userId:", id);
        // console.log("Card userId:", card?.userId.toString());
        console.log("Card status:", card.status);

        // If card inactive → only owner can view it
        if (id) {
            const user = await User.findById(id);
            if (!user) {
                return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
            }

            return res.status(StatusCode.OK).json({
                message: Messages.USER_CARD_FETCHED,
                card,
            });
        } else {
            if (card.status === 'inactive') {
                return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
            }

            return res.status(StatusCode.OK).json({
                message: Messages.USER_CARD_FETCHED,
                card,
            });
        }

    } catch (error: any) {
        console.error("Error in viewCard:", error);
        return res
            .status(StatusCode.INTERNAL_SERVER_ERROR)
            .json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
};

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
        const uploadsDir = path.join(__dirname, "../../uploads");
        const deleteFiles = async (dir: string) => {
            if (fs.existsSync(dir)) {
                fs.readdirSync(dir).forEach(file => {
                    const filePath = path.join(dir, file);
                    fs.unlinkSync(filePath);
                });
            }
        };
        await deleteFiles(uploadsDir);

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