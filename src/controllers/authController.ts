import { Request, Response } from "express"
import { loginSchema, registerSchema, verifyOTPSchema } from "../validations/authValidations";
import { StatusCode } from "../constants/statusCodes";
import { Messages } from "../constants/responseMessages";
import { findUser, findUserByEmail } from "../services/userService";
import { createUser } from "../services/authService";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { uuid, ZodError } from "zod";
import { generateToken } from "../utils/jwt";
import { deleteOtp, generateOtp } from "../utils/otp";
import { sendOtpEmail } from "../utils/mailer"; import { randomUUID } from "crypto";
import axios from "axios";
import { User } from "../models/userModel";

dotenv.config();

export const register = async (req: Request, res: Response) => {
    try {
        const { firstName, lastName, email, phoneNumber, planAvailed, password, confirmPassword } = registerSchema.parse(req.body);
        if (confirmPassword !== password)
            return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.PASSWORD_DOES_NOT_MATCH })
        const existingEmail = await findUser("email", email);
        // const existingEmail = await findUserByEmail(email);
        if (existingEmail) return res.status(StatusCode.CONFLICT).json({ message: Messages.EMAIL_ALREADY_EXISTS });

        const hashedPassword = await bcrypt.hash(password, Number(process.env.SALT || 10))
        // const otp = randomUUID();
        const token = randomUUID();
        const otpExpiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes
        const user = await createUser(firstName, lastName, email, phoneNumber, planAvailed, hashedPassword, token, otpExpiresAt);
        // const user = await createUser(firstName, lastName, email, hashedPassword);
        // return res.json({ user: user });
        if (user) {
            console.log("Inside user")
            // return res.json({ user: user })
            await sendOtpEmail(user?.email, user?.firstName, user?.token);
            // prepare payload for webhook
            const payload = {
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                planAvailed: user.planAvailed,
                createdAt: new Date().toISOString() // or use user.createdAt if available in DB
            };

            // post to webhook
            try {
                await axios.post(
                    "https://services.leadconnectorhq.com/hooks/pw4d3Z7hRkBrsgupzH6i/webhook-trigger/5e5da99a-b901-4da8-a399-71c9e3344710",
                    payload,
                    { headers: { "Content-Type": "application/json" } }
                );
                // console.log("Payload sent to webhook:", payload);
            } catch (err) {
                console.error("Failed to send payload to webhook:", err);
            }
            return res.status(StatusCode.CREATED).json({ message: Messages.REGISTER_SUCCESS, user: user });
        }
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}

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

        await deleteOtp(token);
        const tokenGenerate = generateToken({ id: user?.id, email: user?.email });
        return res.status(StatusCode.OK).json(
            {
                message: Messages.EMAIL_VERIFIED_SUCCESS,
                user: user,
                token: tokenGenerate,
            }
        );
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}

export const resendOTP = async (req: Request, res: Response) => {
    // try {
    //     const { email } = req.body;
    //     const user = await findUser("email", email);
    //     if (!user)
    //         return res.status(StatusCode.NOT_FOUND).json({ message: Messages.NOT_FOUND });

    //     const otp = await generateOtp();
    //     const otpExpiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

    //     await saveOTP(email, otp, otpExpiresAt)
    // } catch (error) {
    //     return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    // }
}

export const login = async (req: Request, res: Response) => {
    try {
        // const { email, password } = req.body;
        const { email, password } = loginSchema.parse(req.body);
        const user = await findUser("email", email);
        if (!user)
            return res.status(StatusCode.CONFLICT).json({ message: Messages.NOT_FOUND });

        const checkPassword = bcrypt.compare(user.password, password);
        if (!checkPassword)
            return res.status(StatusCode.CONFLICT).json({ message: Messages.PASSWORD_DOES_NOT_MATCH });

        // if (!user.otpVerified) {
        //     return res.status(StatusCode.BAD_REQUEST).json({ message: Messages.ACCOUNT_NOT_VERIFIED })
        // }

        const token = generateToken({ id: user._id, email: user.email });
        return res.status(StatusCode.OK).json({ message: Messages.LOGIN_SUCCESS, user, token });
    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}
