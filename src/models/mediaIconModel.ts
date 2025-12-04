import { Schema, model } from "mongoose";
// import { IMediaIcon } from "../types/interface";

const mediaIconSchema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    
    position: { type: String },

    items: [{
        id: { type: String }, // add this
        position: { type: String },
        name: { type: String },
        link: { type: String },
        iconComponent: { type: String }
    }],

}, { timestamps: true });

export const MediaIcon = model("MediaIcon", mediaIconSchema);
