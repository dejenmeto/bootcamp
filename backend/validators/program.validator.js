import { z } from "zod";

// ----- categories -----
export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i, "Use letters, numbers, _ or -"),
  description: z.string().trim().nullable().optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i)
    .optional(),
  description: z.string().trim().nullable().optional(),
  status: z.enum(["active", "inactive", "archived"]).optional(),
});

// ----- programs -----
const deliveryModeEnum = z.enum([
  "online",
  "in_person",
  "hybrid",
  "self_paced",
]);
const programStatusEnum = z.enum(["draft", "published", "paused", "archived"]);

export const listProgramsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  status: programStatusEnum.optional(),
  categoryId: z.string().uuid().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createProgramSchema = z.object({
  name: z.string().trim().min(1).max(200),
  code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i, "Use letters, numbers, _ or -"),
  description: z.string().trim().nullable().optional(),
  objectives: z.string().trim().nullable().optional(),
  duration_weeks: z.coerce.number().int().min(1).max(520).nullable().optional(),
  delivery_mode: deliveryModeEnum.optional(),
  categoryIds: z.array(z.string().uuid()).max(10).optional(),
});

export const updateProgramSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i)
    .optional(),
  description: z.string().trim().nullable().optional(),
  objectives: z.string().trim().nullable().optional(),
  duration_weeks: z.coerce.number().int().min(1).max(520).nullable().optional(),
  delivery_mode: deliveryModeEnum.optional(),
  categoryIds: z.array(z.string().uuid()).max(10).optional(),
});

export const setStatusSchema = z.object({
  status: programStatusEnum,
});
