import { liveSessionRepository } from "../repositories/live-session.repository.js";
import { batchRepository } from "../repositories/batch.repository.js";
import { AppError } from "../utils/app-error.js";

export const liveSessionService = {
  async listByBatch(batchId, query) {
    const batch = await batchRepository.findById(batchId);
    if (!batch) throw AppError.notFound("Batch not found");
    return liveSessionRepository.listByBatch(batchId, {
      from: query.from,
      to: query.to,
      status: query.status,
    });
  },

  async listForUser(userId, query) {
    return liveSessionRepository.listForUser(userId, {
      from: query.from,
      to: query.to,
      status: query.status,
    });
  },

  async getById(id) {
    const session = await liveSessionRepository.findById(id);
    if (!session) throw AppError.notFound("Live session not found");
    return session;
  },

  async create(batchId, data, userId) {
    const batch = await batchRepository.findById(batchId);
    if (!batch) throw AppError.notFound("Batch not found");

    const starts = new Date(data.starts_at);
    const ends = new Date(data.ends_at);
    if (ends <= starts)
      throw AppError.badRequest("ends_at must be after starts_at");

    const created = await liveSessionRepository.create({
      batch_id: batchId,
      curriculum_session_id: data.curriculum_session_id ?? null,
      title: data.title,
      description: data.description,
      meeting_provider: data.meeting_provider,
      meeting_url: data.meeting_url,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      created_by: userId,
    });

    // Fire notification to batch students
    (async () => {
      try {
        const { learningRepository } =
          await import("../repositories/learning.repository.js");
        const { notificationService } =
          await import("./notification.service.js");
        const studentIds =
          await learningRepository.listBatchStudentIds(batchId);
        await notificationService.notifyMany({
          userIds: studentIds,
          type: "session_scheduled",
          data: {
            sessionTitle: created.title,
            startsAt: created.starts_at,
            batchName: batch.name,
          },
        });
      } catch (err) {
        console.error("[notify] session_scheduled failed:", err.message);
      }
    })();

    return created;
  },

  async update(id, data) {
    const existing = await liveSessionRepository.findById(id);
    if (!existing) throw AppError.notFound("Live session not found");
    if (existing.status === "cancelled") {
      throw AppError.badRequest("Cannot edit a cancelled session");
    }
    const updated = await liveSessionRepository.update(id, data);
    return this.getById(updated.id);
  },

  async cancel(id) {
    const existing = await liveSessionRepository.findById(id);
    if (!existing) throw AppError.notFound("Live session not found");
    if (existing.status === "cancelled") {
      throw AppError.badRequest("Session is already cancelled");
    }
    await liveSessionRepository.cancel(id);
    return this.getById(id);
  },

  async delete(id) {
    const existing = await liveSessionRepository.findById(id);
    if (!existing) throw AppError.notFound("Live session not found");
    if (existing.status === "live") {
      throw AppError.badRequest(
        "Cannot delete a live session — cancel it instead",
      );
    }
    await liveSessionRepository.deleteById(id);
  },

  // ============ ATTENDANCE ============
  async getAttendance(sessionId) {
    const session = await liveSessionRepository.findById(sessionId);
    if (!session) throw AppError.notFound("Live session not found");

    const enrolled = await liveSessionRepository.listBatchStudents(
      session.batch_id,
    );
    const marked = await liveSessionRepository.listAttendance(sessionId);
    const markedMap = new Map(marked.map((m) => [m.user_id, m]));

    // Return all enrolled students, with default 'absent' if not yet marked
    return enrolled.map((s) => ({
      user_id: s.user_id,
      email: s.email,
      first_name: s.first_name,
      last_name: s.last_name,
      attendance_status:
        markedMap.get(s.user_id)?.attendance_status ?? "absent",
      remarks: markedMap.get(s.user_id)?.remarks ?? null,
      recorded_at: markedMap.get(s.user_id)?.recorded_at ?? null,
    }));
  },

  async markAttendance(sessionId, entries, recordedBy) {
    const session = await liveSessionRepository.findById(sessionId);
    if (!session) throw AppError.notFound("Live session not found");
    if (session.status === "cancelled") {
      throw AppError.badRequest(
        "Cannot mark attendance for a cancelled session",
      );
    }

    const valid = new Set([
      "present",
      "absent",
      "late",
      "excused",
      "left_early",
    ]);
    for (const e of entries) {
      if (!valid.has(e.attendance_status)) {
        throw AppError.badRequest(
          `Invalid attendance status: ${e.attendance_status}`,
        );
      }
    }

    return liveSessionRepository.bulkUpsertAttendance(
      sessionId,
      entries,
      recordedBy,
    );
  },
};
