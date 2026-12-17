import { z } from "zod";

export const communityPostSchema = z.object({
  body: z.string().trim().min(1).max(5000).transform((value) => value.replace(/\s+/g, " ")),
  disciplineSlug: z.string().trim().min(1).max(100).optional(),
});

