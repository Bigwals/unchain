import mongoose, { Schema } from 'mongoose';

const planSchema: Schema = new Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },
    name: { type: String },
    email: { type: String },
    phone: { type: String },
    affiliateNumber: { type: String },
    productPurchased: { type: String },
    pricePaid: { type: String },
    date: { type: Date },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const Plan = mongoose.model('Plan', planSchema);
