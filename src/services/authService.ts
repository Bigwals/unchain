import { User } from "../models/userModel";

export const createUser = async (
    firstName: string,
    lastName: string,
    email: string,
    phoneNumber: string,
    planAvailed: string,
    password: string,
    // otp: number,
    token: string,
    otpExpiresAt: Date
) => {
    const user = new User({
        firstName,
        lastName,
        email,
        phoneNumber,
        planAvailed,
        password,
        // otp,
        token,
        otpExpiresAt
    });
    if (user)
        return await user.save();
}