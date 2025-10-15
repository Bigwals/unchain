import { Schema, model } from "mongoose";
import { IAccordion } from "../types/interface";

const accordionSchema = new Schema<IAccordion>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    heading: { type: String },
    position: { type: String },
    items: [{
        question: { type: String },
        answer: { type: String },
    }],
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

export const Accordion = model("Accordion", accordionSchema);
