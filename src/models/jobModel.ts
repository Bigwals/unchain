import { Schema, model } from "mongoose";
// import { IJob } from "../types/interface";

// const jobSchema = new Schema<IJob>({
const jobSchema = new Schema({
  cardId: {
    type: Schema.Types.ObjectId,
    ref: "CardInfo"
  },
  heading: { type: String },
  position: { type: String },

  items: [{
    id: { type: Number }, // optional, to track job ID
    jobTitle: { type: String },
    shortDescription: { type: String },
    longDescription: { type: String },
    fillingDeadline: { type: Date }, // matches payload spelling
    salary: { type: String },
    requirements: { type: String },
    selectMediaType: { type: String },
    media: {
      path: { type: String },
      relativePath: { type: String },
      preview: { type: String }
    },
    contactRecruiterLink: { type: String },
    applyNowLink: { type: String }
  }],

  isDeleted: { type: Boolean, default: false }
}, { timestamps: true });


export const Job = model("Job", jobSchema);
