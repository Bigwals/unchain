import { User } from "../models/userModel";
import mongoose from "mongoose";

export const createUser = async (
  firstName: string,
  lastName: string,
  email: string,
  phoneNumber: string,
  planAvailed: string,
  referredBy: mongoose.Types.ObjectId | null, // ✅ correct field name & type
  password: string,
  token: string,
  otpExpiresAt: Date
) => {
  const user = new User({
    firstName,
    lastName,
    email,
    phoneNumber,
    planAvailed,
    affiliateNumber: referredBy, // ✅ correct field name (matches model)
    password,
    token,
    otpExpiresAt,
  });

  return await user.save(); // ✅ no need for "if (user)"
};
