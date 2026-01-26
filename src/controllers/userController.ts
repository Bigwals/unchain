import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { resetPasswordSchema } from "../validations/userValidations";
import { findUser, findUserAndUpdate } from "../services/userService";
import { User } from "../models/userModel";
import { UserMedia } from "../models/userMedia";
import bcrypt from "bcrypt";
import { generateToken, verifyRefreshToken } from "../utils/jwt";
import { CardInfo } from "../models/cardInfoModel";

export const resetPassword = async (req: Request, res: Response): Promise<any> => {
    try {
        const { password, confirmPassword } = req.body;

        const email = (req as any).user.email;
        const user = await findUser("email", email);

        if (!user)
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });

        if (password !== confirmPassword)
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.PASSWORD_DOES_NOT_MATCH });

        const hashedPassword = await bcrypt.hash(password, Number(process.env.SALT) || 10);
        user.password = hashedPassword;
        await user.save();
        return res.status(StatusCode.OK).json({ message: Messages.PASSWORD_CHANGED });
    } catch (error) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}

export const getProfile = async (req: Request, res: Response) => {
    try {
        // const id = (req as any).query.id;
        const id = (req as any).user.id;
        // If you're using auth, you can replace it with: const id = (req as any).user.id;

        // ✅ Populate:
        // - affiliateNumber: The user who referred this one
        // - referredUsers: All users this user referred
        const user = await User.findById(id)
            // .populate("affiliateNumber", "firstName lastName email phoneNumber planAvailed") // who referred me
            .populate("referredUsers", "firstName lastName email phoneNumber planAvailed planPrice")
            .populate("affiliateMembersEarning") // whom I referred
            .populate("userSubscription") // whom I referred

        if (!user) {
            return res
                .status(StatusCode.NOT_FOUND)
                .json({ message: Messages.NOT_FOUND });
        }
        const earnings = (user as any).affiliateMembersEarning ?? [];

        const totalPercentageEarning = earnings.reduce(
            (sum: number, e: any) => sum + (e.percentage || 0),
            0
        );

        // const totalPercentageEarning = (user.affiliateMembersEarning ?? []).reduce(
        //     (sum: number, e: any) => sum + (e.percentage || 0),
        //     0
        // );

        // return res.json({ totalPercentageEarning });

        const referredCount = await User.countDocuments({ affiliateNumber: id });

        return res.status(StatusCode.OK).json({
            message: Messages.USER_PROFILE,
            user,
            referredCount,
            totalPercentageEarning
        });
    } catch (error: any) {
        console.error("Profile fetch error:", error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message,
        });
    }
};

export const uploadAvatar = async (req: Request, res: Response) => {
    try {
        const { cardId } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const MAX_SIZE = 2 * 1024 * 1024; // 2MB
        if (file.size > MAX_SIZE) {
            return res.status(400).json({ message: "File too large. Max allowed size is 2MB." });
        }

        const uploadedMedia = await UserMedia.create({
            cardId,
            url: `/uploads/${file.filename}`, // ✅ store full path to serve easily
        });

        return res.status(200).json({
            message: "Image Uploaded",
            user: uploadedMedia,
        });
    } catch (error: any) {
        return res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

export const refreshAccessToken = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ message: 'Missing refresh token' });

    try {
        verifyRefreshToken(refreshToken);
        const id = (req as any).user.id;
        // return res.json({ userId: id });
        const user = await User.findById(id);
        // return res.json({ userRefreshToken: user?.refreshToken })
        if (!user || user.refreshToken != refreshToken) {
            return res.status(403).json({ message: 'Invalid refresh token' });
        }

        // issue new access token
        // const accessToken = jwt.sign({ id: user.id }, ACCESS_TOKEN_SECRET, { expiresIn: '8h' });
        const tokenGenerate = generateToken({ id: user?.id, email: user?.email });

        // res.json({ token: tokenGenerate });
        return res.status(StatusCode.OK).json({
            message: "Access Token Generated",
            token: tokenGenerate,
        });
    } catch (err) {
        res.status(403).json({ message: 'Invalid or expired refresh token' });
    }
};

export const updateProfile = async (req: Request, res: Response) => {
    try {
        // const { firstName, lastName } = req.body;
        const id = (req as any).user.id;
        // return res.json({ id: id })
        const updatedUser = await User.findByIdAndUpdate(
            id,
            { $set: { ...req.body } },
            { new: true } // returns updated document
        );

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(StatusCode.OK).json({
            message: "Profile updated successfully",
            user: updatedUser,
        });
    } catch (error: any) {
        return res.status(500).json({
            message: "Internal Server Error",
            error: error.message,
        });
    }
};
