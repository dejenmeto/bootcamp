import { z } from "zod";

const statusEnum = z.enum([
  "planned",
  "enrolling",
  "active",
  "completed",
  "cancelled",
  "archived",
]);
const deliveryEnum = z.enum(["online", "in_person", "hybrid", "self_paced"]);
const assignmentTypeEnum = z.enum([
  "instructor",
  "mentor",
  "assistant",
  "coordinator",
]);

export const listBatchesQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  programId: z.string().uuid().optional(),
  status: statusEnum.optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createBatchSchema = z.object({
  program_id: z.string().uuid(),
  curriculum_version_id: z.string().uuid(),
  name: z.string().trim().min(1).max(150),
  batch_code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i),
  batch_year: z.coerce.number().int().min(2000).max(2100),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  enrollment_limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .nullable()
    .optional(),
  delivery_mode: deliveryEnum.optional(),
});

export const updateBatchSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  batch_code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i)
    .optional(),
  batch_year: z.coerce.number().int().min(2000).max(2100).optional(),
  start_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  enrollment_limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .nullable()
    .optional(),
  delivery_mode: deliveryEnum.optional(),
  status: statusEnum.optional(),
});

export const enrollStudentSchema = z.object({
  user_id: z.string().uuid(),
});

export const transferStudentSchema = z.object({
  source_enrollment_id: z.string().uuid(),
  destination_batch_id: z.string().uuid(),
  reason: z.string().trim().max(2000).optional(),
});

export const assignStaffSchema = z.object({
  user_id: z.string().uuid(),
  assignment_type: assignmentTypeEnum,
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(1).max(150),
  group_code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i),
  description: z.string().trim().nullable().optional(),
});

export const addGroupMemberSchema = z.object({
  user_id: z.string().uuid(),
});
