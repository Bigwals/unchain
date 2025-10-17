import { Schema, model } from "mongoose";
// import { IAccordion } from "../types/interface";

const accordionSchema = new Schema({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo",
        required: true
    },
    heading: { type: String },
    position: { type: String },
    items: [{
        id: { type: Number },
        question: { type: String },
        answer: { type: String },
    }],
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });


export const Accordion = model("Accordion", accordionSchema);
