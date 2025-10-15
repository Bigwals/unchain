import { Schema, model } from "mongoose";
import { IAboutSection } from "../types/interface";

const aboutSectionSchema = new Schema<IAboutSection>({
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
    items: [{
        name: { type: String },
        description: { type: String },
        mediaType: { type: String, enum: ["Image", "Video"] },
        mediaUrl: { type: String },
    }],
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

export const AboutSection = model("AboutSection", aboutSectionSchema);
