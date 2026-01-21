import { Schema, model } from "mongoose";
// import { ITestimonials } from "../types/interface";

const testimonialSchema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo",
        required: true
    },
    heading: { type: String },
    position: { type: String },
    // items: [{
    //     id: { type: Number },
    //     title: { type: String },
    //     description: { type: String },
    //     company: { type: String },
    //     logo: {
    //         path: { type: String },
    //         relativePath: { type: String },
    //         preview: { type: String }
    //     },
    //     websiteLink: { type: String },
    //     resumeLink: { type: String },
    //     preparationLink: { type: String },
    //     downloadLink: { type: String },
    //     takeExamLink: { type: String },
    //     examProcess: { type: String },
    // }],

    items: [
        {
            id: { type: Number },

            title: {
                label: { type: String },
                value: { type: String }
            },

            company: {
                label: { type: String },
                value: { type: String }
            },

            examProcess: {
                label: { type: String },
                value: { type: String }
            },

            description: { type: String },

            logo: {
                path: { type: String },
                relativePath: { type: String },
                preview: { type: String }
            },

            links: [
                {
                    id: { type: String },     // "link_1"
                    label: { type: String },  // "Website Link"
                    value: { type: String }   // URL
                }
            ]
        }
    ],
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });


export const Testimonial = model("Testimonial", testimonialSchema);