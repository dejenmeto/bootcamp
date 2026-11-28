import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email("Invalid email");
const accountStatusEnum = z.enum([
  "pending",
  "active",
  "locked",
  "suspended",
  "disabled",
]);

export const listUsersQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  roleCode: z.string().trim().optional(),
  status: accountStatusEnum.optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createUserSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(40).optional().nullable(),
  roleCodes: z.array(z.string().trim()).min(1).optional(),
});

export const updateUserSchema = z.object({
  email: emailSchema.optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  account_status: accountStatusEnum.optional(),
  profile: z
    .object({
      first_name: z.string().trim().max(100).optional(),
      middle_name: z.string().trim().max(100).nullable().optional(),
      last_name: z.string().trim().max(100).optional(),
      display_name: z.string().trim().max(200).nullable().optional(),
      city: z.string().trim().max(100).nullable().optional(),
      region: z.string().trim().max(100).nullable().optional(),
      country_code: z.string().trim().length(2).nullable().optional(),
    })
    .optional(),
});

export const setRolesSchema = z.object({
  roles: z.array(z.string().trim()).max(10),
});
