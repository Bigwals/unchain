import { Schema, model } from "mongoose";
// import { IAboutSection } from "../types/interface";

const aboutSectionSchema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    sectionType: {
        type: String,
        enum: ["aboutCompany", "aboutMe"],
        required: true
    },
    position: { type: String },
    heading: { type: String },
    // items: [{
    //     name: { type: String },
    //     description: { type: String },
    //     mediaType: { type: String, enum: ["Image", "Video"] },
    //     mediaUrl: { type: String },
    // }],
    items: [{
        id: { type: String }, // ✅ added to match payload
        title: { type: String },
        description: { type: String },
        type: { type: String, enum: ["image", "video"] },
        media: {
            path: { type: String },
            relativePath: { type: String },
            preview: { type: String }
        },
        youtubeLink: { type: String },
        flip: { type: Boolean }
    }],

    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

export const AboutSection = model("AboutSection", aboutSectionSchema);
