import { Schema, model } from "mongoose";
import { IUserMedia } from "../types/interface";

const userMediaSchema: Schema = new Schema<IUserMedia>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    url: { type: String },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const UserMedia = model("UserMedia", userMediaSchema);