import { Schema, model } from "mongoose";
// import { IReview } from "../types/interface";

const reviewSchema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    position: { type: String },
    placeId: { type: String },
    totalReviews: { type: Number },
    reviews: [{
        author: {
            name: String,
            profileUrl: String,
            photo: String
        },
        rating: Number,
        time: Date,
        relativeTime: String,
        reviewText: String,
        reviewUrl: String
    }],
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

export const Review = model("Review", reviewSchema);
