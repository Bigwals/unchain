import { Schema, model } from "mongoose";
import { ITestimonials } from "../types/interface";

const testimonialSchema: Schema = new Schema<ITestimonials>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    heading: {
        type: String
    },
    position: { type: String },
    items: [{
        name: { type: String },
        company: { type: String },
        description: { type: String },
        logoUrl: { type: String },
        websiteLink: { type: String },
        resumeLink: { type: String },
        preparationLink: { type: String },
        downloadLink: { type: String },
        examLink: { type: String },
    }],
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const Testimonial = model("Testimonial", testimonialSchema);