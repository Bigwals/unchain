import nodemailer from "nodemailer";
import { tokenEmailTemplate, passwordTokenEmailTemplate } from "../templates/EmailTemplate";
import dotenv from "dotenv";
dotenv.config();

const transporter = nodemailer.createTransport({
    service: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: true,
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
    },
});

// export const sendOtpEmail = async (to: string, firstName: string, otp: number) => {
export const sendOtpEmail = async (to: string, firstName: string, token: string) => {
    console.log(firstName, token);
    const html = tokenEmailTemplate(firstName, token);
    const subject = "Token for email verification"
    const info = await transporter.sendMail({
        from: process.env.MAIL_USER,
        to,
        subject,
        html,
    });
    console.log("Email Sent: %s", info.messageId);
};

export const sendForgotPasswordEmail = async (to: string, firstName: string, token: string) => {
    console.log(firstName, token);
    const html = passwordTokenEmailTemplate(firstName, token);
    const subject = "Token for reset password"
    const info = await transporter.sendMail({
        from: process.env.MAIL_USER,
        to,
        subject,
        html,
    });
    console.log("Email Sent: %s", info.messageId);
};