import { Schema, model } from "mongoose";
// import { ISocialMedia } from "../types/interface";

const socialMediaSchema: Schema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    position: { type: String },
    // id: { type: String }, // from payload
    // title: { type: String },
    // url: { type: String },
    // icon: { type: String },     // optional
    // isDeleted: { type: Boolean, default: false }

    items: [{
        id: { type: String }, // add this
        position: { type: String },
        name: { type: String },
        link: { type: String },
        iconComponent: { type: String }
    }],
},
    { timestamps: true }
);

export const SocialMedia = model("SocialMedia", socialMediaSchema);