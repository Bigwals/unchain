import { z } from 'zod';

export const resetPasswordSchema = z.object({
    password: z.string().min(8, "Password is required & must be 8 characters"),
    confirmPassword: z.string().min(8, "Confirm password is required & should be same as password")
});