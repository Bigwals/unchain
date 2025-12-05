import { Schema, model } from "mongoose";
// import { ISocialMedia } from "../types/interface";

const socialMediaSchema: Schema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },

    position: { type: String },

    items: [{
        position: { type: String },
        id: { type: String }, // from payload
        title: { type: String },
        url: { type: String },
        icon: { type: String },     // optional
        isDeleted: { type: Boolean, default: false }
    }],

},
    { timestamps: true }
);

export const SocialMedia = model("SocialMedia", socialMediaSchema);