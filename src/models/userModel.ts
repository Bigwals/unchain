import mongoose, { Schema, Document } from 'mongoose';
import { IUser } from '../types/interface';

const userSchema: Schema = new Schema<IUser>({
    firstName: { type: String },
    lastName: { type: String },
    isActive: { type: Boolean, default: true },
    status: { type: Boolean, default: true },
    email: { type: String },
    phoneNumber: { type: String },
    planAvailed: { type: String },
    password: { type: String },
    token: { type: String },
    // token: { type: Number },
    otpVerified: { type: Boolean, default: false },
    otpExpiresAt: { type: Date },
    role: {
        type: String,
        enum: ["admin", "user"],
        default: "user"
    },
    isDeleted: { type: Boolean, default: false }
},
    { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
