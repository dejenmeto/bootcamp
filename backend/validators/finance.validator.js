import { z } from "zod";

export const createFeeStructureSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().nullable().optional(),
  currency: z.string().length(3).optional(),
  total_amount: z.coerce.number().min(0),
  effective_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  effective_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  items: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(255),
        amount: z.coerce.number().min(0),
      }),
    )
    .min(1),
});

export const updateFeeStructureSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().nullable().optional(),
  total_amount: z.coerce.number().min(0).optional(),
  effective_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  effective_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  status: z.enum(["active", "inactive", "archived"]).optional(),
});

export const createInvoiceSchema = z.object({
  user_id: z.string().uuid(),
  program_id: z.string().uuid().nullable().optional(),
  batch_id: z.string().uuid().nullable().optional(),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  currency: z.string().length(3).optional(),
  discount_amount: z.coerce.number().min(0).optional(),
  tax_amount: z.coerce.number().min(0).optional(),
  notes: z.string().trim().nullable().optional(),
  items: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(255),
        quantity: z.coerce.number().positive().optional(),
        unit_price: z.coerce.number().min(0),
      }),
    )
    .min(1),
});

export const voidInvoiceSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
});

export const recordPaymentSchema = z.object({
  user_id: z.string().uuid(),
  amount: z.coerce.number().positive(),
  payment_method: z.enum([
    "cash",
    "bank_transfer",
    "mobile_money",
    "card",
    "other",
  ]),
  payment_date: z.string().nullable().optional(),
  external_reference: z.string().trim().max(150).nullable().optional(),
  notes: z.string().trim().nullable().optional(),
  allocations: z
    .array(
      z.object({
        invoice_id: z.string().uuid(),
        amount: z.coerce.number().positive(),
      }),
    )
    .optional(),
});

export const requestRefundSchema = z.object({
  payment_id: z.string().uuid(),
  amount: z.coerce.number().positive(),
  reason: z.string().trim().min(1).max(2000),
});

export const updateRefundStatusSchema = z.object({
  status: z.enum(["approved", "rejected", "processed", "cancelled"]),
});
