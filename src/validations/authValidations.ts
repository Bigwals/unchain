import { z } from "zod";
import { email } from "zod/v4/core/regexes.cjs";

export const registerSchema = z.object({
  firstName: z.string().min(1, "firstName is required"),
  lastName: z.string().min(1, "lastName is required"),
  email: z.string().email("Invalid email format").min(1, "email is required"),
  phoneNumber: z.string().min(1, "phoneNumber is required"),
  planAvailed: z.string().min(1, "plan is required"),
  planPrice: z.string().optional(),
  affiliateNumber: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(8, "Confirm password must be at least 8 characters")
});

export const loginSchema = z.object({
  email: z.string().email().min(1, "email is required"),
  password: z.string().min(1, "password is required"),
});

export const verifyOTPSchema = z.object({
  otp: z.number().min(1, "otp is required")
});