import { z } from "zod";

const projectTypeEnum = z.enum(["individual", "group"]);

export const createProjectSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  instructions: z.string().trim().nullable().optional(),
  phase_id: z.string().uuid().nullable().optional(),
  project_type: projectTypeEnum.optional(),
  max_score: z.coerce.number().positive().nullable().optional(),
});

export const updateProjectSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  instructions: z.string().trim().nullable().optional(),
  project_type: projectTypeEnum.optional(),
  max_score: z.coerce.number().positive().nullable().optional(),
});

export const addMilestoneSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  sequence_number: z.coerce.number().int().positive(),
  due_at: z.string().nullable().optional(),
  is_required: z.coerce.boolean().optional(),
});

export const assignProjectSchema = z.object({
  batch_id: z.string().uuid(),
  due_at: z.string().nullable().optional(),
});

export const submitProjectSchema = z
  .object({
    repository_url: z.string().trim().url().nullable().optional(),
    deployment_url: z.string().trim().url().nullable().optional(),
    description: z.string().trim().nullable().optional(),
    technologies: z.array(z.string().trim()).optional(),
    file_ids: z.array(z.string().uuid()).optional(),
  })
  .refine(
    (data) =>
      data.repository_url ||
      data.deployment_url ||
      (data.file_ids?.length ?? 0) > 0,
    {
      message:
        "At least one of repository_url, deployment_url, or file_ids is required",
    },
  );

export const reviewSubmissionSchema = z.object({
  decision: z.enum(["accepted", "rejected", "revision_requested", "pending"]),
  score: z.coerce.number().min(0).nullable().optional(),
  strengths: z.string().trim().nullable().optional(),
  improvement_areas: z.string().trim().nullable().optional(),
  feedback: z.string().trim().nullable().optional(),
  revision_instructions: z.string().trim().nullable().optional(),
  revision_due_at: z.string().nullable().optional(),
});
