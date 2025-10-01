import { User } from "../models/userModel";

export const generateOtp = async () => {
    return Math.floor(100000 + Math.random() * 900000);
}

export const deleteOtp = async (token: string) => {
    const user = await User.findOne({ token });
    if (user) {
        // user?.token = null;
        user.otpVerified = true;
        return await user.save();
    }
    return false;
};

// export const saveOTP = async (email: string, otp: number, otpExpiresAt: Date) => {
//     const user = await User.findOne({ email });
//     if (user) {
//         user.otp = otp;
//         user.otpVerified = false;
//         user.otpExpiresAt = otpExpiresAt;
//         return await user.save();
//     }
//     return false;
// };

