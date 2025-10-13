import { Schema, model } from "mongoose";
import { IMediaIcon } from "../types/interface";

const mediaIconSchema = new Schema<IMediaIcon>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    name: { type: String },
    link: { type: String },
    iconComponent: { type: String }
}, { timestamps: true });

export const MediaIcon = model("MediaIcon", mediaIconSchema);
