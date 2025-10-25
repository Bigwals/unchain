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
import { sendOtpEmail } from "../utils/mailer";
import { randomUUID } from "crypto";
import axios from "axios";
import { saveUserPlan } from "../services/planService";

dotenv.config();

export const purchasePlan = async (req: Request, res: Response) => {
    try {
        const { name, email, phone, affiliateNumber, productPurchased, pricePaid, date } = req.body;

        const plan = await saveUserPlan(name, email, phone, affiliateNumber, productPurchased, pricePaid, date);
        // const user = await createUser(firstName, lastName, email, hashedPassword);
        // return res.json({ user: user });
        if (!plan)
            return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: "Something went wrong, while purchasing plan ", plan: plan });

        return res.status(StatusCode.CREATED).json({ message: Messages.PLAN_PURCHASED, plan: plan });

    } catch (error) {
        if (error instanceof ZodError) {
            return res.status(StatusCode.BAD_REQUEST).json({
                message: error.issues.map(e => e.message)
            });
        }
        return res.status(StatusCode.INTERNAL_SERVER_ERROR).json({ message: Messages.INTERNAL_SERVER_ERROR });
    }
}