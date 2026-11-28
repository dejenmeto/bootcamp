import { z } from "zod";

export const batchIdParamSchema = z.object({
  batchId: z.string().uuid(),
});

export const lessonIdParamSchema = z.object({
  batchId: z.string().uuid(),
  lessonId: z.string().uuid(),
});
