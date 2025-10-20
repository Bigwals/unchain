import { Request, Response } from "express"
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { resetPasswordSchema } from "../validations/userValidations";
import { findUserAndUpdate } from "../services/userService";
import { CardInfo } from "../models/cardInfoModel";
import { SocialMedia } from "../models/socialMediaModel";
import { Testimonial } from "../models/testimonialModel";
// import { ISocialMedia, ITestimonials } from "../types/interface";
import { User } from "../models/userModel";
import { UserMedia } from "../models/userMedia";

export const resetPassword = (req: Request, res: Response) => {
    // try {
    //     const { password, confirmPassword } = resetPasswordSchema.parse(req.body);
    //     if (confirmPassword !== password)
    //         return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.PASSWORD_DOES_NOT_MATCH })

    //     const userId = (req as any).user.id;

    //     const changePassword = await findUserAndUpdate(userId);

    //     if (!changePassword)
    //         return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });

    //     return res.status(StatusCode.OK).json({ message: Messages.PASSWORD_CHANGED });

    // } catch (error) {
    //     return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    // }
};

// export const getProfile = async (req: Request, res: Response) => {
//     try {
//         const id = (req as any).query.id;
//         // return res.json({userId});
//         const user = await User.findById(id);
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
        const id = (req as any).query.id;
        // return res.json({userId});
        const user = await User.findById(id);
        if (!user) {
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });
        }
        return res.status(StatusCode.OK).json({ message: Messages.USER_PROFILE, user });
    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}
export const myProfile = async (req: Request, res: Response) => {
    try {
        const id = (req as any).user.id;
        // return res.json({userId: id})
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: "not found" });
        }
        return res.status(200).json({ message: "User Found Successfully", user: user });
    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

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
