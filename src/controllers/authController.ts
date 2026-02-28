import { Request, Response } from "express"
import { loginSchema, registerSchema, verifyOTPSchema } from "../validations/authValidations";
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { isPaidPlan, normalizePlanName } from "../constants/pricingConfig";
import { findUser, findUserByEmail } from "../services/userService";
import { createUser } from "../services/authService";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { uuid, ZodError } from "zod";
import { generateRefreshToken, generateToken, verifyRefreshToken } from "../utils/jwt";
import { deleteEmailToken, deleteForgotPasswordToken, generateOtp } from "../utils/otp";
import { sendOtpEmail, sendForgotPasswordEmail } from "../utils/mailer";
import { randomUUID } from "crypto";
import { CardInfo } from "../models/cardInfoModel";
import { User } from "../models/userModel";
import axios from "axios";
import mongoose from "mongoose";

dotenv.config();

export const register = async (req: Request, res: Response) => {
    try {
        // ✅ Validate input with Zod
        const {
            firstName,
            lastName,
            email,
            phoneNumber,
            planAvailed,
            planPrice,
            affiliateNumber,
            password,
            confirmPassword,
        } = registerSchema.parse(req.body);

        // ✅ Check password confirmation
        if (confirmPassword !== password) {
            return res
                .status(StatusCode.BAD_REQUEST)
                .json({ message: Messages.PASSWORD_DOES_NOT_MATCH });
        }

        // ✅ Check for existing user
        const existingEmail = await findUser("email", email);
        if (existingEmail) {
            return res
                .status(StatusCode.CONFLICT)
                .json({ message: Messages.EMAIL_ALREADY_EXISTS });
        }

        // ✅ Hash password
        const hashedPassword = await bcrypt.hash(
            password,
            Number(process.env.SALT || 10)
        );

        // ✅ Generate token and expiry
        const token = randomUUID();
        const otpExpiresAt = new Date(Date.now() + 20 * 60 * 1000); // 20 minutes

        // Convert pricePlan into Number

        const convertedPlanPrice = Number(planPrice)

        // ✅ Convert affiliateNumber → ObjectId if provided
        const referredBy = affiliateNumber
            ? new mongoose.Types.ObjectId(affiliateNumber)
            : null;

        const percentage = referredBy
            ? convertedPlanPrice * 0.10
            : 0;
        // ? Math.round(convertedPlanPrice * 0.10)
        // : 0;

        // return res.json({ percentage })

        // ✅ Create user
        const user = await createUser(
            firstName,
            lastName,
            email,
            phoneNumber,
            planAvailed,
            convertedPlanPrice,
            percentage,
            referredBy, // ✅ correct param order
            hashedPassword,
            token,
            otpExpiresAt
        );
        await sendOtpEmail(user.email, user.firstName, user.token);

        // ✅ Prepare payload for webhook
        const payload = {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phoneNumber: user.phoneNumber,
            planAvailed: user.planAvailed,
            createdAt: new Date().toISOString(),
        };

        // ✅ Send payload to webhook
        try {
            await axios.post(
                // https://services.leadconnectorhq.com/hooks/pw4d3Z7hRkBrsgupzH6i/webhook-trigger/5e5da99a-b901-4da8-a399-71c9e3344710

                "https://services.leadconnectorhq.com/hooks/pw4d3Z7hRkBrsgupzH6i/webhook-trigger/5e5da99a-b901-4da8-a399-71c9e3344710",
                payload,
                { headers: { "Content-Type": "application/json" } }
            );
        } catch (err) {
            console.error("Failed to send payload to webhook:", err);
        }

        // ✅ Return success
        return res
            .status(StatusCode.CREATED)
            .json({ message: Messages.REGISTER_SUCCESS, user });
    } catch (error: any) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map((e) => e.message),
            });
        }

        console.error("Registration error:", error);
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
            message: Messages.INTERNAL_SERVER_ERROR,
            error: error.message,
        });
    }
};

export const verifyEmail = async (req: Request, res: Response): Promise<any> => {
    try {
        const token = req?.query?.token;

        // if (typeof token !== "string") {
        //     return res.status(400).json({ message: "Invalid or missing token" });
        // }

        // return res.json({ token: token });
        const user = await findUser("token", token as string);
        
        if (!user || user?.token != token) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.INVALID_OTP });
        }

        if (new Date(user?.otpExpiresAt).getTime() < Date.now()) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.EXPIRED_OTP });
        }

        const tokenGenerate = generateToken({ id: user?._id, email: user?.email, role: user?.role, phoneNo: user?.phoneNumber });
        const refreshTokenGenerate = generateRefreshToken({ id: user?._id, email: user?.email, role: user?.role, phoneNo: user?.phoneNumber });
        await deleteEmailToken(token, refreshTokenGenerate);
        return res.status(StatusCode.OK).json(
            {
                message: Messages.EMAIL_VERIFIED_SUCCESS,
                user: user,
                token: tokenGenerate,
                refreshToken: refreshTokenGenerate,
            }
        );
    } catch (error: any) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}

// export const verifyEmail = async (req: Request, res: Response) => {
//     try {
//         const token = req.query.token;

//         if (typeof token !== "string") {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: "Invalid or missing token",
//             });
//         }

//         const user = await findUser("token", token);

//         if (!user) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: Messages.INVALID_OTP,
//             });
//         }

//         if (!user.otpExpiresAt || new Date(user.otpExpiresAt).getTime() < Date.now()) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: Messages.EXPIRED_OTP,
//             });
//         }

//         // Mark email verified
//         await User.findByIdAndUpdate(user._id, {
//             $set: { otpVerified: true, token: null, otpExpiresAt: null },
//         });

        
//         const userId = new mongoose.Types.ObjectId(user._id as string) ; 
//         await CardInfo.updateOne(
//             { userId, type: "Forever forever free" },
//             {
//                 $setOnInsert: {
//                     userId,
//                     cardName: "New Card",
//                     type: "Forever forever free",
//                     planType: "Forever forever free",
//                     status: "active",
//                 },
//             },
//             { upsert: true }
//         );

//         // Generate JWT tokens
//         const accessToken = generateToken({
//             id: user._id,
//             email: user.email,
//             role: user.role,
//             phoneNo: user.phoneNumber,
//         });

//         const refreshToken = generateRefreshToken({
//             id: user._id,
//             email: user.email,
//             role: user.role,
//             phoneNo: user.phoneNumber,
//         });

//         return res.status(StatusCode.OK).json({
//             message: Messages.EMAIL_VERIFIED_SUCCESS,
//             token: accessToken,
//             refreshToken: refreshToken,
//         });
//     } catch (error) {
//         console.error("Verify email error:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//         });
//     }
// };

// export const verifyEmail = async (req: Request, res: Response) => {
//     try {
//         const token = req.query.token;

//         if (typeof token !== "string") {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: "Invalid or missing token",
//             });
//         }

//         const user = await User.findOne({ token });

//         if (!user) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: Messages.INVALID_OTP,
//             });
//         }

//         if (!user.otpExpiresAt || new Date(user.otpExpiresAt).getTime() < Date.now()) {
//             return res.status(StatusCode.BAD_REQUEST).json({
//                 message: Messages.EXPIRED_OTP,
//             });
//         }

//         // Mark email verified
//         await User.findByIdAndUpdate(user._id, {
//             $set: { otpVerified: true, token: null, otpExpiresAt: null },
//         });

//         const userId = new mongoose.Types.ObjectId(user._id as string);

//         // Default card structure
//         const defaultCard = {
//             userId,
//             cardName: "New Card",
//             type: "Forever forever free",
//             planType: "Forever forever free",
//             status: "active",
//             subscriptionId: null,
//             hasPaidSetupFee: false,
//             addons: [],
//             yourInformation: {
//                 name: "New",
//                 personalProfile: "dfasdfsdf",
//                 email: user.email || "",
//                 phone: "",
//                 PaymentLink: "",
//                 position: "1",
//                 buttons: [],
//             },
//             clientServices: {
//                 position: "1",
//                 calendlyLink: "",
//                 paymentLink: "",
//             },
//             styleAndColor: {
//                 position: "4",
//                 fontFamily: "'Montserrat', sans-serif",
//                 eachSectionHeadingColor: "#FFFFFF",
//                 allParagraphWordingColor: "#CCCCCC",
//                 buttonWordingColor: "black",
//                 allButtonsBackgroundColor: "#00F5A0",
//                 sectionBackgroundColor: "#151B1E",
//                 entireCardColor: "black",
//                 mainTitleColor: "#46FA8D",
//             },
//             seo: {
//                 position: "6",
//                 metaTitle: "",
//                 metaDescription: "",
//                 keywords: [],
//             },
//             isCanceling: false,
//             cancelAt: null,
//             isDeleted: false,
//             seoData: null,
//             uploadMedia: [
//                 {
//                     position: "2",
//                     headshot: { type: "image", media: null, youtubeLink: "" },
//                     logo: null,
//                     background: null,
//                     isDeleted: false,
//                 },
//             ],
//             mediaicons: [
//                 {
//                     position: "3",
//                     items: [
//                         { id: "1", position: "3", name: "Contact", link: "", iconComponent: "FaUser" },
//                         { id: "2", position: "3", name: "Appointment", link: "", iconComponent: "BsCalendarCheck" },
//                         { id: "3", position: "3", name: "Website", link: "", iconComponent: "TbWorldWww" },
//                         { id: "4", position: "3", name: "Email", link: user.email || "", iconComponent: "MdOutlineEmail" },
//                     ],
//                 },
//             ],
//             socialMedia: [
//                 { position: "5", items: [] },
//             ],
//         };
//         // Upsert card
//         await CardInfo.updateOne(
//             { userId, type: "Forever forever free" },
//             { $setOnInsert: defaultCard },
//             { upsert: true }
//         );

//         // Fetch the card to return in response
//         const card = await CardInfo.findOne({ userId, type: "Forever forever free" });

//         // Generate JWT tokens
//         const accessToken = generateToken({
//             id: user._id,
//             email: user.email,
//             role: user.role,
//             phoneNo: user.phoneNumber,
//         });

//         const refreshToken = generateRefreshToken({
//             id: user._id,
//             email: user.email,
//             role: user.role,
//             phoneNo: user.phoneNumber,
//         });

//         return res.status(StatusCode.OK).json({
//             message: "User card fetched",
//             token: accessToken,
//             refreshToken: refreshToken,
//             card,
//         });
//     } catch (error) {
//         console.error("Verify email error:", error);
//         return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({
//             message: Messages.INTERNAL_SERVER_ERROR,
//         });
//     }
// };
export const verifyPasswordToken = async (req: Request, res: Response): Promise<any> => {
    try {
        const token = req?.query?.token;

        // if (typeof token !== "string") {
        //     return res.status(400).json({ message: "Invalid or missing token" });
        // }

        // return res.json({ token: token });
        const user = await findUser("passwordToken", token as string);

        if (!user || user?.passwordToken != token) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.INVALID_OTP });
        }

        if (new Date(user?.passwordTokenExpiresAt).getTime() < Date.now()) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.EXPIRED_OTP });
        }

        await deleteForgotPasswordToken(token);
        const tokenGenerate = generateToken({ id: user?.id, email: user?.email, role: user?.role, phoneNo: user?.phoneNumber });
        return res.status(StatusCode.OK).json(
            {
                message: Messages.FORGOT_PASSWORD_TOKEN,
                user: user,
                token: tokenGenerate,
            }
        );
    } catch (error: any) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}

export const resendToken = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;
        const user = await findUser("email", email);

        if (!user)
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });

        const token = randomUUID();
        const otpExpiresAt = new Date(Date.now() + 20 * 60 * 1000); // 20 minutes

        user.token = token;
        user.otpExpiresAt = otpExpiresAt;

        await user.save();
        await sendOtpEmail(user?.email, user?.firstName, token);

        return res.status(StatusCode.OK).json({
            message: "Verification token has been resent successfully."
        });
    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

export const forgotPassword = async (req: Request, res: Response): Promise<any> => {
    try {
        const { email } = req.body;
        const user = await findUser("email", email);

        if (!user)
            return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });

        const passwordToken = randomUUID();
        const passwordTokenExpiresAt = new Date(Date.now() + 20 * 60 * 1000); // 20 minute

        user.passwordToken = passwordToken;
        user.passwordTokenExpiresAt = passwordTokenExpiresAt;

        await user.save();
        await sendForgotPasswordEmail(user?.email, user?.firstName, passwordToken);

        return res.status(StatusCode.OK).json({
            message: "Forgot password token has been sent successfully."
        });
    } catch (error: any) {
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const user = await findUser("email", email);

        if (!user)
            return res.status(StatusCode.CONFLICT).json({ message: Messages.NOT_FOUND });

        const checkPassword = await bcrypt.compare(password, user.password);

        if (!checkPassword)
            return res.status(StatusCode.CONFLICT).json({ message: Messages.PASSWORD_DOES_NOT_MATCH });

        if (!user.otpVerified) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.ACCOUNT_NOT_VERIFIED })
        }

        const normalizedPlan = normalizePlanName(user.planAvailed);
        if (normalizedPlan && isPaidPlan(normalizedPlan) && !user.isPaymentSucceed) {
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.PAYMENT_DID_NOT_SUCCEED })
        }

        const token = generateToken({ id: user?._id, email: user?.email, role: user?.role, phoneNo: user?.phoneNumber });
        const refreshToken = generateRefreshToken({ id: user?._id, email: user?.email, role: user?.role, phoneNo: user?.phoneNumber });

        user.refreshToken = refreshToken;
        await user.save();

        return res.status(StatusCode.OK).json({ message: Messages.LOGIN_SUCCESS, user, token, refreshToken });
    } catch (error: any) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR, error: error.message });
    }
}
