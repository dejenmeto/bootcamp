import { z } from "zod";

const dateTimeString = z.string().refine((v) => !isNaN(Date.parse(v)), {
  message: "Invalid ISO datetime",
});

export const createLiveSessionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().nullable().optional(),
  curriculum_session_id: z.string().uuid().nullable().optional(),
  meeting_provider: z.string().trim().max(50).nullable().optional(),
  meeting_url: z.string().trim().url().nullable().optional().or(z.literal("")),
  starts_at: dateTimeString,
  ends_at: dateTimeString,
});

export const updateLiveSessionSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().nullable().optional(),
  meeting_provider: z.string().trim().max(50).nullable().optional(),
  meeting_url: z.string().trim().url().nullable().optional().or(z.literal("")),
  recording_url: z
    .string()
    .trim()
    .url()
    .nullable()
    .optional()
    .or(z.literal("")),
  starts_at: dateTimeString.optional(),
  ends_at: dateTimeString.optional(),
  status: z.enum(["scheduled", "live", "completed", "cancelled"]).optional(),
});

export const attendanceEntrySchema = z.object({
  user_id: z.string().uuid(),
  attendance_status: z.enum([
    "present",
    "absent",
    "late",
    "excused",
    "left_early",
  ]),
  remarks: z.string().trim().max(500).nullable().optional(),
});

export const markAttendanceSchema = z.object({
  entries: z.array(attendanceEntrySchema).min(1).max(500),
});
