import { Schema, model } from "mongoose";
import { IUploadMedia } from "../types/interface";

const uploadMediaSchema: Schema = new Schema<IUploadMedia>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    headShotImageUrl: { type: String },
    businessLogoUrl: { type: String },
    backgroundImageUrl: { type: String },
    isDeleted: { type: Boolean, default: false }
}, 
{ timestamps: true }
);

export const UploadMedia = model("UploadMedia", uploadMediaSchema);