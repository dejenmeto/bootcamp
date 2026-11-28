import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  legal_name: z.string().trim().max(250).nullable().optional(),
  tagline: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().nullable().optional(),
  website_url: z
    .string()
    .trim()
    .url("Invalid URL")
    .nullable()
    .optional()
    .or(z.literal("")),
  contact_email: z
    .string()
    .trim()
    .email("Invalid email")
    .nullable()
    .optional()
    .or(z.literal("")),
  contact_phone: z.string().trim().max(40).nullable().optional(),
  country_code: z.string().trim().length(2).nullable().optional(),
  timezone: z.string().trim().max(80).optional(),
  default_currency: z.string().trim().length(3).optional(),
  address_line: z.string().trim().nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  branding: z.record(z.any()).optional(),
  settings: z.record(z.any()).optional(),
  logo_file_id: z.string().uuid().nullable().optional(),
});
