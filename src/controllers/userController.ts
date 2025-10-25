import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { resetPasswordSchema } from "../validations/userValidations";
import { findUser, findUserAndUpdate } from "../services/userService";
import { CardInfo } from "../models/cardInfoModel";
import { SocialMedia } from "../models/socialMediaModel";
import { Testimonial } from "../models/testimonialModel";
// import { ISocialMedia, ITestimonials } from "../types/interface";
import { User } from "../models/userModel";
import { UserMedia } from "../models/userMedia";
import bcrypt from "bcrypt";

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

// export const getProfile = async (req: Request, res: Response) => {
//     try {
//         const id = (req as any).query.id;
//         // const id = (req as any).user.id;
//         // return res.json({userId});
//         const user = await User.findById(id).populate('affiliateNumber');
//         if (!user) {
//             return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
//         }
//         return res.status(StatusCode.OK).json({ message: Messages.USER_PROFILE, user });
//     } catch (error: any) {
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
//     }
// }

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
            .populate("referredUsers", "firstName lastName email phoneNumber planAvailed"); // whom I referred

        if (!user) {
            return res
                .status(StatusCode.NOT_FOUND)
                .json({ message: Messages.NOT_FOUND });
        }
        
        const referredCount = await User.countDocuments({ affiliateNumber: id });

        return res.status(StatusCode.OK).json({
            message: Messages.USER_PROFILE,
            user,
            referredCount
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
