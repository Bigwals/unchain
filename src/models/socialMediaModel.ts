import { Schema, model } from "mongoose";
import { ISocialMedia } from "../types/interface";

const socialMediaSchema: Schema = new Schema<ISocialMedia>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    position: { type: String },
    title: { type: String },
    mediaUrl: { type: String },
    icon: { type: String },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const SocialMedia = model("SocialMedia", socialMediaSchema);