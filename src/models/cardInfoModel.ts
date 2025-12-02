// cardInfo.ts
import { Schema, model } from "mongoose";
// import { ICardInfo } from "../types/interface";

const cardInfoSchema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },
    cardName: {
        type: String
    },

    status: {
        type: String,
        default: "active"
    },
    
    type: {
        type: String,
    },

    // ✅ yourInformation
    // yourInformation: {
    //     position: { type: String },
    //     name: { type: String },
    //     email: { type: String },
    //     buttons: [{
    //         name: { type: String },
    //         link: { type: String, optional },
    //         type: { type: String }
    //     }]
    // },
    yourInformation: {
        name: { type: String },
        personalProfile: { type: String },
        email: { type: String },
        phone: { type: String },
        PaymentLink: { type: String },
        calendar: { type: String }, // corrected spelling from 'clander'
        position: { type: String },
        buttons: [
            {
                id: { type: Number },
                name: { type: String },
                link: { type: String }, 
                type: { type: String },
                actionType: { type: String },
            },
        ],
    },

    // ✅ clientServices
    clientServices: {
        position: { type: String },
        calendlyLink: { type: String },
        paymentLink: { type: String }
    },

    // ✅ style and colors
    styleAndColor: {
        // sectionHeadingColor: { type: String },
        // paragraphColor: { type: String },
        // headingColor: { type: String },
        position: { type: String },
        fontFamily: { type: String },
        eachSectionHeadingColor: { type: String },
        eachSectionTitleColor: { type: String },
        allParagraphWordingColor: { type: String },
        buttonWordingColor: { type: String },
        allButtonsBackgroundColor: { type: String },
        sectionBackgroundColor: { type: String },
        iconSectionButtonWording: { type: String },
        iconBackgroundColor: { type: String },
        entireCardColor: { type: String },
        mainTitleColor: { type: String }
        // buttonColor: { type: String },
        // buttonBackground: { type: String },
        // backgroundColor: { type: String },
        // mainHeadingColor: { type: String }
    },
// 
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

cardInfoSchema.virtual("reviews", {
  ref: "Review", // ✅ should reference Review model, not Job
  localField: "_id",
  foreignField: "cardId"
});

cardInfoSchema.virtual("mediaicons", {
  ref: "MediaIcon", // ✅ should reference Review model, not Job
  localField: "_id",
  foreignField: "cardId"
});

export const CardInfo = model("CardInfo", cardInfoSchema);
