import mongoose, { Schema, Document } from 'mongoose';
import { IUser } from '../types/interface';

const userSchema: Schema = new Schema<IUser>({
    firstName: { type: String },
    lastName: { type: String },
    isActive: { type: Boolean, default: true },
    status: { type: Boolean, default: true },
    email: { type: String },
    phoneNumber: { type: String },
    // planAvailed: { type: String },
    // planPrice: { type: Number },
    password: { type: String },
    token: { type: String },
    passwordToken: { type: String },
    refreshToken: { type: String },
    passwordTokenExpiresAt: { type: Date },
    // token: { type: Number },
    otpVerified: { type: Boolean, default: false },
    otpExpiresAt: { type: Date },
    affiliateNumber: {
        type: Schema.Types.ObjectId,
        ref: "User", // references same model
        default: null,
    },
    role: {
        type: String,
        enum: ["admin", "user"],
        default: "user"
    },
    // isPaymentSucceed: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    stripeCustomerId: { type: String },

},
    { timestamps: true }
);

// ✅ Virtual field to get all referred users
userSchema.virtual("referredUsers", {
    ref: "User",
    localField: "_id",
    foreignField: "affiliateNumber",
    justOne: false,
});

userSchema.virtual("media", {
    ref: "UserMedia",
    localField: "_id",
    foreignField: "userId",
});

userSchema.virtual("cards", {
    ref: "CardInfo",
    localField: "_id",
    foreignField: "userId",
});

userSchema.virtual("affiliateMembersEarning", {
    ref: "AffiliateMembersEarning",
    localField: "_id",
    foreignField: "userId",
});

userSchema.virtual("userSubscription", {
    ref: "Plan",
    localField: "_id",
    foreignField: "userId",
});

// Ensure virtuals appear in JSON responses
userSchema.set("toJSON", { virtuals: true });
userSchema.set("toObject", { virtuals: true });

export const User = mongoose.model<IUser>('User', userSchema);
