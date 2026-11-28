import { z } from "zod";

export const submitApplicationSchema = z.object({
  motivation: z.string().trim().min(1).max(5000),
  experience: z.string().trim().max(5000).nullable().optional(),
  contact_phone: z.string().trim().max(40).nullable().optional(),
  education_details: z.record(z.any()).optional(),
});

export const listAdmissionsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  programId: z.string().uuid().optional(),
  status: z
    .enum([
      "draft",
      "submitted",
      "under_review",
      "information_requested",
      "approved",
      "rejected",
      "withdrawn",
      "enrolled",
    ])
    .optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const reviewApplicationSchema = z.object({
  decision: z.enum([
    "approved",
    "rejected",
    "request_information",
    "under_review",
  ]),
  comments: z.string().trim().max(2000).nullable().optional(),
});

export const approveAndEnrollSchema = z.object({
  batch_id: z.string().uuid(),
  comments: z.string().trim().max(2000).nullable().optional(),
});
