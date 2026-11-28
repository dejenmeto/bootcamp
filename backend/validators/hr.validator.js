import { z } from "zod";

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(1).max(150),
  code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_-]+$/i),
  description: z.string().trim().nullable().optional(),
  manager_user_id: z.string().uuid().nullable().optional(),
});

export const updateDepartmentSchema = createDepartmentSchema.partial().extend({
  status: z.enum(["active", "inactive"]).optional(),
});

export const createEmployeeSchema = z.object({
  user_id: z.string().uuid(),
  employee_number: z.string().trim().min(1).max(60),
  department_id: z.string().uuid().nullable().optional(),
  employment_type: z
    .enum(["full_time", "part_time", "contract", "temporary", "intern"])
    .optional(),
  job_title: z.string().trim().max(150).nullable().optional(),
  hire_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  salary_amount: z.coerce.number().min(0).nullable().optional(),
  salary_currency: z.string().length(3).optional(),
  notes: z.string().trim().nullable().optional(),
});

export const updateEmployeeSchema = z.object({
  department_id: z.string().uuid().nullable().optional(),
  employment_type: z
    .enum(["full_time", "part_time", "contract", "temporary", "intern"])
    .optional(),
  job_title: z.string().trim().max(150).nullable().optional(),
  hire_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  termination_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  salary_amount: z.coerce.number().min(0).nullable().optional(),
  employment_status: z
    .enum(["active", "on_leave", "terminated", "suspended"])
    .optional(),
  notes: z.string().trim().nullable().optional(),
});

export const createLeaveSchema = z.object({
  leave_type: z.enum([
    "annual",
    "sick",
    "unpaid",
    "maternity",
    "paternity",
    "bereavement",
    "other",
  ]),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().max(2000).nullable().optional(),
});

export const reviewLeaveSchema = z.object({
  status: z.enum(["approved", "rejected", "cancelled"]),
  review_notes: z.string().trim().max(2000).nullable().optional(),
});
