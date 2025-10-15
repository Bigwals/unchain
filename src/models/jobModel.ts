import { Schema, model } from "mongoose";
import { IJob } from "../types/interface";

const jobSchema = new Schema<IJob>({
    cardId: {
        type: Schema.Types.ObjectId,
        ref: "CardInfo"
    },
    heading: { type: String },
    position: { type: String },
    items: [{
        title: { type: String },
        shortDescription: { type: String },
        longDescription: { type: String },
        selectMediaType: { type: String },
        mediaUrl: { type: String },
        fillingDeadline: { type: Date },
        salary: { type: String },
        qualification: { type: String },
        contactRecruiterLink: { type: String },
        applyNowLink: { type: String },
    }],
    isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

export const Job = model("Job", jobSchema);
