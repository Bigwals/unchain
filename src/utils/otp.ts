import { User } from "../models/userModel";

export const generateOtp = async () => {
    return Math.floor(100000 + Math.random() * 900000);
}

export const deleteEmailToken = async (token: string, refreshToken: string) => {
    const user = await User.findOne({ token });
    if (user) {
        user.token = "";
        user.refreshToken = refreshToken;
        user.otpVerified = true;
        return await user.save();
    }
    return false;
};

export const deleteForgotPasswordToken = async (passwordToken: string) => {
    const user = await User.findOne({ passwordToken });
    if (user) {
        user.passwordToken = "";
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

