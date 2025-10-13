import { Schema, model } from "mongoose";
import { IReview } from "../types/interface";

const reviewSchema = new Schema<IReview>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    name: { type: String },
    comment: { type: String },
    rating: { type: Number },
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

export const Review = model("Review", reviewSchema);
