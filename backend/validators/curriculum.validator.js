import { z } from "zod";

// ---------- versions ----------
export const createVersionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  effective_from: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
});

export const updateVersionSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  effective_from: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
});

// ---------- phases ----------
export const createPhaseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(100),
  completion_rules: z.record(z.any()).optional(),
});

export const updatePhaseSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(100).optional(),
  completion_rules: z.record(z.any()).optional(),
});

// ---------- weeks ----------
export const createWeekSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(200),
});

export const updateWeekSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(200).optional(),
});

// ---------- sessions ----------
const deliveryTypeEnum = z.enum([
  "self_paced",
  "instructor_led",
  "live",
  "hybrid",
]);

export const createSessionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(200),
  estimated_minutes: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .nullable()
    .optional(),
  delivery_type: deliveryTypeEnum.optional(),
});

export const updateSessionSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(200).optional(),
  estimated_minutes: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .nullable()
    .optional(),
  delivery_type: deliveryTypeEnum.optional(),
});

// ---------- lessons ----------
export const createLessonSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  content: z.string().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(200),
  estimated_minutes: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .nullable()
    .optional(),
  is_required: z.coerce.boolean().optional(),
});

export const updateLessonSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  content: z.string().nullable().optional(),
  sequence_number: z.coerce.number().int().min(1).max(200).optional(),
  estimated_minutes: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .nullable()
    .optional(),
  is_required: z.coerce.boolean().optional(),
});
