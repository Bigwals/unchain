import { Schema, model } from "mongoose";
import { IUploadMedia } from "../types/interface";

const uploadMediaSchema: Schema = new Schema<IUploadMedia>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    position: { type: String },
    // headShotImageUrl: { type: String },
    headShotImageUrl: {
        mediaType: {
            type: String, // "image" or "video"
            enum: ["image", "video"],
            required: false,
        },
        mediaUrl: {
            type: String,
            required: false,
        }
    },
    businessLogoUrl: { type: String },
    backgroundImageUrl: { type: String },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const UploadMedia = model("UploadMedia", uploadMediaSchema);