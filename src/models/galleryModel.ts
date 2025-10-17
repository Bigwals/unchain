import { Schema, model } from "mongoose";
// import { IGallery } from "../types/interface";

const gallerySchema: Schema = new Schema(
  {
    cardId: {
      type: Schema.Types.ObjectId,
      ref: "CardInfo",
      required: true,
    },
    heading: { type: String }, // ✅ renamed from sectionTitle → heading
    position: { type: String },
    items: [
      {
        title: { type: String },
        description: { type: String },
        type: { type: String }, // e.g. "image" or "video"
        media: {
          path: { type: String },
          relativePath: { type: String },
          preview: { type: String },
        },
        youtubeLink: { type: String },
        flip: { type: Boolean, default: false },
        id: { type: Number },
      },
    ],
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Gallery = model("Gallery", gallerySchema);
