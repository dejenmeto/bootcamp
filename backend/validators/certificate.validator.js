import { z } from "zod";

export const createTemplateSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().nullable().optional(),
  template_data: z.record(z.any()).optional(),
  file_id: z.string().uuid().nullable().optional(),
});

export const updateTemplateSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().nullable().optional(),
  template_data: z.record(z.any()).optional(),
  status: z.enum(["active", "inactive", "archived"]).optional(),
});

export const issueCertificateSchema = z.object({
  user_id: z.string().uuid(),
  program_id: z.string().uuid(),
  batch_id: z.string().uuid().nullable().optional(),
  template_id: z.string().uuid().nullable().optional(),
});

export const revokeCertificateSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
});
