import mongoose, { Schema } from 'mongoose';

const planSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    // name: { type: String },
    // email: { type: String },
    // phone: { type: String },
    cardId: {
      type: Schema.Types.ObjectId,
      ref: "CardInfo",
      required: true
    },
    
    pricePaid: { type: String },
    planType: { type: String },
    priceId: { type: String },
    customerId: { type: String },
    subscriptionId: { type: String },
    status: { type: String, default: "active" }, // active, canceled, past_due
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date },
    latestInvoice: { type: String },
    currency: { type: String },
    addons: { type: Array },
    paymentMethod: { type: String },
    paymentMethodId: { type: String },
    cancelAt: { type: Date },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Plan = mongoose.model('Plan', planSchema);
