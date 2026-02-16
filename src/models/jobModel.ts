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

  // items: [{
  //   id: { type: Number }, // optional, to track job ID
  //   jobTitle: { type: String },
  //   shortDescription: { type: String },
  //   longDescription: { type: String },
  //   fillingDeadline: { type: Date }, // matches payload spelling
  //   salary: { type: String },
  //   requirements: { type: String },
  //   selectMediaType: { type: String },
  //   media: {
  //     path: { type: String },
  //     relativePath: { type: String },
  //     preview: { type: String }
  //   },
  //   contactRecruiterLink: { type: String },
  //   applyNowLink: { type: String }
  // }],

  // items: [
  //   {
  //     id: { type: Number },

  //     jobTitle: {
  //       label: { type: String },
  //       value: { type: String }
  //     },

  //     salary: {
  //       label: { type: String },
  //       value: { type: String }
  //     },

  //     filingDeadline: {        // ⚠️ spelling changed
  //       label: { type: String },
  //       value: { type: Date }  // stored as Date
  //     },

  //     contactRecruiterLink: {
  //       label: { type: String },
  //       value: { type: String }
  //     },

  //     applyNowLink: {
  //       label: { type: String },
  //       value: { type: String }
  //     },

  //     shortDescription: { type: String },
  //     longDescription: { type: String },
  //     requirements: { type: String },

  //     type: { type: String },        // image / video / file
  //     media: { type: String },       // URL or file path
  //     mediaURL: { type: String }      // optional CDN URL
  //   }
  // ],
  items: [
    {
      id: Number,

      jobTitle: {
        label: String,
        value: String
      },

      salary: {
        label: String,
        value: String
      },

      fillingDeadline: {
        label: String,
        value: Date
      },

      contactRecruiterLink: {
        label: String,
        value: String
      },

      applyNowLink: {
        label: String,
        value: String
      },

      shortDescription: String,
      longDescription: String,
      requirements: String,

      // mediaType: {
      //   type: String,
      //   enum: ["image", "video", "file"]
      // },
      selectMediaType: {
        type: String,
        enum: ["image", "video", "file"]
      },


      media: {
        path: String,
        relativePath: String,
        preview: String
      }
    }
  ],
  isDeleted: { type: Boolean, default: false }
}, { timestamps: true });


export const Job = model("Job", jobSchema);
