import { z } from "zod";

export const manualUnlockSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
});

export const manualOverrideSchema = z.object({
  status: z.enum(["completed", "failed"]),
  reason: z.string().trim().min(1).max(1000),
  notes: z.string().trim().max(2000).nullable().optional(),
});
