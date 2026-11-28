import { z } from "zod";

export const updatePreferenceSchema = z.object({
  emailEnabled: z.coerce.boolean().optional(),
  inAppEnabled: z.coerce.boolean().optional(),
});

export const broadcastSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(2000),
  linkUrl: z.string().trim().max(500).nullable().optional(),
  roleCode: z.string().trim().max(80).nullable().optional(),
});

export const auditQuerySchema = z.object({
  actorId: z.string().uuid().optional(),
  entityType: z.string().trim().max(60).optional(),
  entityId: z.string().uuid().optional(),
  action: z.string().trim().max(80).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});
