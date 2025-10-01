import { Schema, model } from "mongoose";
import { ITestimonials } from "../types/interface";

const testimonialSchema: Schema = new Schema<ITestimonials>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    name: { type: String },
    company: { type: String },
    description: { type: String },
    imageUrl: { type: String },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const Testimonial = model("Testimonial", testimonialSchema);