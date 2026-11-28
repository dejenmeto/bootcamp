import { z } from "zod";

const resourceTypeEnum = z.enum([
  "video",
  "pdf",
  "document",
  "text",
  "code",
  "project_file",
  "design_file",
  "external_link",
  "checklist",
  "assignment",
  "question",
]);

export const createResourceSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  resource_type: resourceTypeEnum,
  file_id: z.string().uuid().nullable().optional(),
  external_url: z.string().trim().url().nullable().optional().or(z.literal("")),
  content_text: z.string().nullable().optional(),
  provider: z.string().trim().max(50).nullable().optional(),
  duration_seconds: z.coerce.number().int().min(0).nullable().optional(),
});

export const updateResourceSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  duration_seconds: z.coerce.number().int().min(0).nullable().optional(),
});

export const attachResourceSchema = z.object({
  resource_id: z.string().uuid(),
  sequence_number: z.coerce.number().int().min(1).optional(),
  is_required: z.coerce.boolean().optional(),
});

export const reorderResourcesSchema = z.object({
  ordered_ids: z.array(z.string().uuid()).min(1),
});

export const createChecklistSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  checklist_type: z.enum(["lesson", "phase"]),
  phase_id: z.string().uuid().nullable().optional(),
  lesson_id: z.string().uuid().nullable().optional(),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().nullable().optional(),
        is_required: z.coerce.boolean().optional(),
      }),
    )
    .min(1)
    .max(50),
});

export const updateChecklistSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
});

export const replaceItemsSchema = z.object({
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().nullable().optional(),
        is_required: z.coerce.boolean().optional(),
      }),
    )
    .min(1)
    .max(50),
});

export const toggleItemSchema = z.object({
  is_completed: z.coerce.boolean(),
});
