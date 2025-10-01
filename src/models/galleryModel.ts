import { Schema, model } from "mongoose";
import { IGallery } from "../types/interface";

const gallerySchema: Schema = new Schema<IGallery>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    imageUrl: { type: String },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const Gallery = model("Gallery", gallerySchema);