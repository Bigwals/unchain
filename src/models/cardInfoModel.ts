// cardInfo.ts
import { Schema, model } from "mongoose";
import { ICardInfo } from "../types/interface";
import { optional } from "zod";

const cardInfoSchema = new Schema<ICardInfo>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },

    // ✅ yourInformation
    yourInformation: {
        position: { type: String },
        name: { type: String },
        email: { type: String },
        // phone: { type: String },
        // personalProfile: { type: String },
        // PaymentLink: { type: String },
        // calendar: { type: String },
        // buttons: [{ type: Map of: String }]
        buttons: [{
            name: { type: String },
            link: { type: String, optional },
            type: { type: String }
        }]
    },

    // ✅ clientServices
    clientServices: {
        position: { type: String },
        calendlyLink: { type: String },
        paymentLink: { type: String }
    },

    // ✅ style and colors
    styleAndColor: {
        position: { type: String },
        headingColor: { type: String },
        paragraphColor: { type: String },
        buttonColor: { type: String },
        buttonBackground: { type: String },
        sectionBgColor: { type: String },
        iconColor: { type: String },
        iconBgColor: { type: String },
        mainHeadingColor: { type: String }
    },

    // ✅ SEO section
    seo: {
        position: { type: String },
        metaTitle: { type: String },
        metaDescription: { type: String },
        keywords: [{ type: String }]
    },

    // ✅ Virtual references
    isDeleted: { type: Boolean, default: false }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Virtual relations
cardInfoSchema.virtual("socialMedia", {
    ref: "SocialMedia",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("gallery", {
    ref: "Gallery",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("testimonials", {
    ref: "Testimonial",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("uploadMedia", {
    ref: "UploadMedia",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("accordion", {
    ref: "Accordion",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("aboutSections", {
    ref: "AboutSection",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("jobs", {
    ref: "Job",
    localField: "_id",
    foreignField: "cardId"
});

export const CardInfo = model("CardInfo", cardInfoSchema);
