import { z } from "zod";

const assessmentTypeEnum = z.enum([
  "exam",
  "quiz",
  "assignment",
  "practical",
  "project",
]);
const questionTypeEnum = z.enum([
  "single_choice",
  "multiple_choice",
  "true_false",
  "short_answer",
  "essay",
  "code",
]);

export const createAssessmentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  instructions: z.string().trim().nullable().optional(),
  assessment_type: assessmentTypeEnum,
  total_marks: z.coerce.number().positive(),
  pass_mark: z.coerce.number().min(0),
  duration_minutes: z.coerce.number().int().positive().nullable().optional(),
  max_attempts: z.coerce.number().int().positive().nullable().optional(),
});

export const updateAssessmentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  instructions: z.string().trim().nullable().optional(),
  duration_minutes: z.coerce.number().int().positive().nullable().optional(),
  max_attempts: z.coerce.number().int().positive().nullable().optional(),
  total_marks: z.coerce.number().positive().optional(),
  pass_mark: z.coerce.number().min(0).optional(),
});

export const addQuestionSchema = z.object({
  question_text: z.string().trim().min(1),
  question_type: questionTypeEnum,
  marks: z.coerce.number().positive(),
  explanation: z.string().trim().nullable().optional(),
  settings: z.record(z.any()).optional(),
  options: z
    .array(
      z.object({
        option_text: z.string().trim().min(1),
        is_correct: z.coerce.boolean().optional(),
      }),
    )
    .optional(),
});

export const updateQuestionSchema = z.object({
  question_text: z.string().trim().min(1).optional(),
  marks: z.coerce.number().positive().optional(),
  explanation: z.string().trim().nullable().optional(),
  options: z
    .array(
      z.object({
        option_text: z.string().trim().min(1),
        is_correct: z.coerce.boolean().optional(),
      }),
    )
    .optional(),
});

export const assignToBatchSchema = z.object({
  batch_id: z.string().uuid(),
  available_from: z.string().nullable().optional(),
  due_at: z.string().nullable().optional(),
});

export const submitAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        question_id: z.string().uuid(),
        selected_option_ids: z.array(z.string().uuid()).optional(),
        answer_text: z.string().nullable().optional(),
      }),
    )
    .max(200),
});

export const gradeAnswerSchema = z.object({
  awarded_marks: z.coerce.number().min(0),
  feedback: z.string().trim().nullable().optional(),
});
