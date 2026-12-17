import { z } from "zod";

export const liveEventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  disciplineSlug: z.string().trim().min(1).max(100).optional(),
  startsAt: z.string().datetime(),
});

