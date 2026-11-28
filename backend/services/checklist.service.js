import { checklistRepository } from "../repositories/checklist.repository.js";
import { learningRepository } from "../repositories/learning.repository.js";
import { AppError } from "../utils/app-error.js";

export const checklistService = {
  async create(data, userId) {
    if (!data.items || data.items.length === 0) {
      throw AppError.badRequest("Checklist must have at least one item");
    }
    return checklistRepository.create({ ...data, created_by: userId });
  },

  async getById(id) {
    const c = await checklistRepository.findById(id);
    if (!c) throw AppError.notFound("Checklist not found");
    return c;
  },

  async listByLesson(lessonId) {
    return checklistRepository.listByLesson(lessonId);
  },

  async listByPhase(phaseId) {
    return checklistRepository.listByPhase(phaseId);
  },

  async update(id, data) {
    const c = await checklistRepository.findById(id);
    if (!c) throw AppError.notFound("Checklist not found");
    return checklistRepository.update(id, data);
  },

  async replaceItems(id, items) {
    const c = await checklistRepository.findById(id);
    if (!c) throw AppError.notFound("Checklist not found");
    if (!items || items.length === 0) {
      throw AppError.badRequest("Checklist must have at least one item");
    }
    return checklistRepository.replaceItems(id, items);
  },

  async delete(id) {
    const c = await checklistRepository.findById(id);
    if (!c) throw AppError.notFound("Checklist not found");
    await checklistRepository.deleteById(id);
  },

  // ===== STUDENT SIDE =====
  async getForStudent(checklistId, batchId, userId) {
    const c = await checklistRepository.findById(checklistId);
    if (!c) throw AppError.notFound("Checklist not found");

    // Verify enrollment
    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment)
      throw AppError.forbidden("You are not enrolled in this batch");

    const completions = await checklistRepository.getCompletions(
      checklistId,
      batchId,
      userId,
    );
    const items = c.items.map((item) => ({
      ...item,
      is_completed: completions.get(item.id)?.is_completed ?? false,
      completed_at: completions.get(item.id)?.completed_at ?? null,
    }));

    const required = items.filter((i) => i.is_required);
    const completedRequired = required.filter((i) => i.is_completed).length;
    const percent =
      required.length === 0
        ? 100
        : Math.round((completedRequired / required.length) * 100);

    return { ...c, items, progress_percent: percent };
  },

  async toggleItem(checklistId, itemId, batchId, userId, isCompleted) {
    const c = await checklistRepository.findById(checklistId);
    if (!c) throw AppError.notFound("Checklist not found");

    const enrollment = await learningRepository.findActiveEnrollment(
      userId,
      batchId,
    );
    if (!enrollment)
      throw AppError.forbidden("You are not enrolled in this batch");

    const item = c.items.find((i) => i.id === itemId);
    if (!item) throw AppError.notFound("Checklist item not found");

    return checklistRepository.setItemCompletion({
      checklistId,
      itemId,
      batchId,
      userId,
      isCompleted,
    });
  },
};
