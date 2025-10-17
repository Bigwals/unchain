import { Schema, model } from "mongoose";
// import { IUploadMedia } from "../types/interface";

const uploadMediaSchema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo",
        required: true
    },
    position: { type: String },
    headshot: {
        type: {
            type: String, // e.g., "image"
        },
        media: {
            path: { type: String },
            relativePath: { type: String },
            preview: { type: String }
        },
        youtubeLink: { type: String }
    },
    logo: {
        path: { type: String },
        relativePath: { type: String },
        preview: { type: String }
    },
    background: {
        path: { type: String },
        relativePath: { type: String },
        preview: { type: String }
    },
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

export const UploadMedia = model("UploadMedia", uploadMediaSchema);