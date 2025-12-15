import { Schema, model } from "mongoose";

const seoSchema = new Schema(
  {
    cardId: {
      type: Schema.Types.ObjectId,
      ref: "CardInfo",
      required: true,
    },

    seoJson: {
      title: {
        type: String,
        trim: true,
      },

      meta: [
        {
          name: {
            type: String,
          },
          property: {
            type: String,
          },
          content: {
            type: String,
            required: true,
          },
        },
      ],

      script: [
        {
          type: {
            type: String, // e.g. "text/javascript"
          },
          innerHTML: {
            type: String,
          },
          src: {
            type: String,
          },
          async: {
            type: Boolean,
            default: false,
          },
        },
      ],

      noscript: [
        {
          innerHTML: {
            type: String,
            required: true,
          },
        },
      ],
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const Seo = model("Seo", seoSchema);
