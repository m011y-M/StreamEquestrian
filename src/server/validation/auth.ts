import { z } from "zod";

export const signInSchema = z.object({
  email: z.email().trim().max(254).toLowerCase(),
  password: z.string().min(8).max(128),
});

export const signUpSchema = signInSchema.extend({
  displayName: z.string().trim().min(2).max(60),
});

export const resetPasswordSchema = z.object({
  email: z.email().trim().max(254).toLowerCase(),
});
