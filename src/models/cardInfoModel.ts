// cardInfo.ts
import { Schema, model } from "mongoose";
import { ICardInfo } from "../types/interface";

const cardInfoSchema: Schema = new Schema<ICardInfo>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },
    profileInfo: {
        cardName: { type: String },
        personalProfile: { type: String },
        email: { type: String },
        phoneNumber: { type: String },
    },
    colors: [{
        type: Map, of: String
    }],
    aboutCompanyInfo: {
        name: { type: String },
        description: { type: String },
        mediaUrl: { type: String },
        isDeleted: { type: Boolean, default: false },
    },
    aboutMeInfo: {
        description: { type: String },
        mediaUrl: { type: String },
        isDeleted: { type: Boolean, default: false },
    },
    seo: {
        metaTitle: { type: String },
        metaDescription: { type: String },
        keywords: [{ type: String }]
    },
    clientServices: {
        setAnAppointment: { type: String },
        payment_shopping_link: { type: String }
    },
    isDeleted: { type: Boolean, default: false }
},
    {
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    },
);

// 👉 Add virtuals for references
cardInfoSchema.virtual("socialMediaLinks", {
    ref: "SocialMedia",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("testimonials", {
    ref: "Testimonial",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("gallery", {
    ref: "Gallery",
    localField: "_id",
    foreignField: "cardId"
});

cardInfoSchema.virtual("uploadMedia", {
    ref: "UploadMedia",
    localField: "_id",
    foreignField: "cardId"
});

export const CardInfo = model("CardInfo", cardInfoSchema);
