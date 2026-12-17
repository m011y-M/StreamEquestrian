import { z } from "zod";

export const mediaIntentSchema = z.object({
  title: z.string().trim().min(1).max(160),
  disciplineSlug: z.string().trim().min(1).max(100).optional(),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]),
  sizeBytes: z.number().int().positive().max(52428800),
});

export const reportSchema = z.object({
  targetType: z.enum(["media_item", "community_post", "comment", "profile"]),
  targetId: z.uuid(),
  reason: z.string().trim().min(1).max(2000),
});

