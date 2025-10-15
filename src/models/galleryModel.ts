import { Schema, model } from "mongoose";
import { IGallery } from "../types/interface";

const gallerySchema: Schema = new Schema<IGallery>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    sectionTitle: {
        type: String,
    },
    position: { type: String },
    items: [{
        title: { type: String },
        description: { type: String },
        // url: { type: Map, of: String },
        mediaUrl: { type: String },
    }],
    // imageUrl: { type: String },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const Gallery = model("Gallery", gallerySchema);