import {
  versionRepository,
  phaseRepository,
  weekRepository,
  sessionRepository,
  lessonRepository,
  curriculumTreeRepository,
} from "../repositories/curriculum.repository.js";
import { programRepository } from "../repositories/program.repository.js";
import { AppError } from "../utils/app-error.js";

// ---------- helpers ----------
async function assertVersionEditableByPhase(phaseId) {
  const phase = await phaseRepository.findById(phaseId);
  if (!phase) throw AppError.notFound("Phase not found");
  const version = await versionRepository.findById(phase.curriculum_version_id);
  if (version.status === "published") {
    throw AppError.badRequest("Cannot modify a published curriculum.");
  }
  return { phase, version };
}

async function assertVersionEditableByWeek(weekId) {
  const week = await weekRepository.findById(weekId);
  if (!week) throw AppError.notFound("Week not found");
  await assertVersionEditableByPhase(week.phase_id);
  return week;
}

async function assertVersionEditableBySession(sessionId) {
  const session = await sessionRepository.findById(sessionId);
  if (!session) throw AppError.notFound("Session not found");
  await assertVersionEditableByWeek(session.week_id);
  return session;
}

// ---------- versions ----------
export const versionService = {
  async listByProgram(programId) {
    const program = await programRepository.findById(programId);
    if (!program) throw AppError.notFound("Program not found");
    return versionRepository.listByProgram(programId);
  },

  async getById(id) {
    const v = await versionRepository.findById(id);
    if (!v) throw AppError.notFound("Curriculum version not found");
    return v;
  },

  async create(programId, data, userId) {
    const program = await programRepository.findById(programId);
    if (!program) throw AppError.notFound("Program not found");
    const created = await versionRepository.create({
      program_id: programId,
      ...data,
      created_by: userId,
    });
    return this.getById(created.id);
  },

  async update(id, data) {
    const existing = await versionRepository.findById(id);
    if (!existing) throw AppError.notFound("Curriculum version not found");
    if (existing.status === "published") {
      throw AppError.badRequest(
        "Cannot edit a published curriculum. Archive it first.",
      );
    }
    await versionRepository.update(id, data);
    return this.getById(id);
  },

  async publish(id) {
    const existing = await versionRepository.findById(id);
    if (!existing) throw AppError.notFound("Curriculum version not found");
    if (existing.status === "published") return existing;
    const updated = await versionRepository.publish(id);
    return this.getById(updated.id);
  },

  async archive(id) {
    const existing = await versionRepository.findById(id);
    if (!existing) throw AppError.notFound("Curriculum version not found");
    const updated = await versionRepository.archive(id);
    return this.getById(updated.id);
  },

  async delete(id) {
    const existing = await versionRepository.findById(id);
    if (!existing) throw AppError.notFound("Curriculum version not found");
    if (existing.status === "published") {
      throw AppError.badRequest(
        "Cannot delete a published curriculum. Archive it first.",
      );
    }
    await versionRepository.deleteById(id);
  },
};

// ---------- phases ----------
export const phaseService = {
  async listByVersion(versionId) {
    const version = await versionRepository.findById(versionId);
    if (!version) throw AppError.notFound("Curriculum version not found");
    return phaseRepository.listByVersion(versionId);
  },

  async getById(id) {
    const p = await phaseRepository.findById(id);
    if (!p) throw AppError.notFound("Phase not found");
    return p;
  },

  async create(versionId, data) {
    const version = await versionRepository.findById(versionId);
    if (!version) throw AppError.notFound("Curriculum version not found");
    if (version.status === "published") {
      throw AppError.badRequest("Cannot add phases to a published curriculum.");
    }
    const created = await phaseRepository.create({
      curriculum_version_id: versionId,
      ...data,
    });
    return this.getById(created.id);
  },

  async update(id, data) {
    const existing = await phaseRepository.findById(id);
    if (!existing) throw AppError.notFound("Phase not found");
    const version = await versionRepository.findById(
      existing.curriculum_version_id,
    );
    if (version.status === "published") {
      throw AppError.badRequest(
        "Cannot edit phases of a published curriculum.",
      );
    }
    await phaseRepository.update(id, data);
    return this.getById(id);
  },

  async delete(id) {
    const existing = await phaseRepository.findById(id);
    if (!existing) throw AppError.notFound("Phase not found");
    const version = await versionRepository.findById(
      existing.curriculum_version_id,
    );
    if (version.status === "published") {
      throw AppError.badRequest(
        "Cannot delete phases of a published curriculum.",
      );
    }
    await phaseRepository.deleteById(id);
  },
};

// ---------- weeks ----------
export const weekService = {
  async listByPhase(phaseId) {
    const phase = await phaseRepository.findById(phaseId);
    if (!phase) throw AppError.notFound("Phase not found");
    return weekRepository.listByPhase(phaseId);
  },

  async getById(id) {
    const w = await weekRepository.findById(id);
    if (!w) throw AppError.notFound("Week not found");
    return w;
  },

  async create(phaseId, data) {
    await assertVersionEditableByPhase(phaseId);
    return weekRepository.create({ phase_id: phaseId, ...data });
  },

  async update(id, data) {
    const week = await weekRepository.findById(id);
    if (!week) throw AppError.notFound("Week not found");
    await assertVersionEditableByPhase(week.phase_id);
    await weekRepository.update(id, data);
    return this.getById(id);
  },

  async delete(id) {
    const week = await weekRepository.findById(id);
    if (!week) throw AppError.notFound("Week not found");
    await assertVersionEditableByPhase(week.phase_id);
    await weekRepository.deleteById(id);
  },
};

// ---------- sessions ----------
export const sessionService = {
  async listByWeek(weekId) {
    const week = await weekRepository.findById(weekId);
    if (!week) throw AppError.notFound("Week not found");
    return sessionRepository.listByWeek(weekId);
  },

  async getById(id) {
    const s = await sessionRepository.findById(id);
    if (!s) throw AppError.notFound("Session not found");
    return s;
  },

  async create(weekId, data) {
    await assertVersionEditableByWeek(weekId);
    return sessionRepository.create({
      week_id: weekId,
      ...data,
      delivery_type: data.delivery_type ?? "self_paced",
    });
  },

  async update(id, data) {
    const session = await sessionRepository.findById(id);
    if (!session) throw AppError.notFound("Session not found");
    await assertVersionEditableByWeek(session.week_id);
    await sessionRepository.update(id, data);
    return this.getById(id);
  },

  async delete(id) {
    const session = await sessionRepository.findById(id);
    if (!session) throw AppError.notFound("Session not found");
    await assertVersionEditableByWeek(session.week_id);
    await sessionRepository.deleteById(id);
  },
};

// ---------- lessons ----------
export const lessonService = {
  async listBySession(sessionId) {
    const session = await sessionRepository.findById(sessionId);
    if (!session) throw AppError.notFound("Session not found");
    return lessonRepository.listBySession(sessionId);
  },

  async getById(id) {
    const l = await lessonRepository.findById(id);
    if (!l) throw AppError.notFound("Lesson not found");
    return l;
  },

  async create(sessionId, data) {
    await assertVersionEditableBySession(sessionId);
    return lessonRepository.create({
      session_id: sessionId,
      ...data,
      is_required: data.is_required ?? true,
    });
  },

  async update(id, data) {
    const lesson = await lessonRepository.findById(id);
    if (!lesson) throw AppError.notFound("Lesson not found");
    await assertVersionEditableBySession(lesson.session_id);
    await lessonRepository.update(id, data);
    return this.getById(id);
  },

  async delete(id) {
    const lesson = await lessonRepository.findById(id);
    if (!lesson) throw AppError.notFound("Lesson not found");
    await assertVersionEditableBySession(lesson.session_id);
    await lessonRepository.deleteById(id);
  },
};

// ---------- tree ----------
export const treeService = {
  async getByVersion(versionId) {
    const tree = await curriculumTreeRepository.getByVersion(versionId);
    if (!tree) throw AppError.notFound("Curriculum version not found");
    return tree;
  },
};
