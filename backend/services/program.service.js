import { programRepository } from "../repositories/program.repository.js";
import { AppError } from "../utils/app-error.js";

export const programService = {
  // ----- categories -----
  async listCategories() {
    return programRepository.listCategories();
  },

  async getCategoryById(id) {
    const cat = await programRepository.findCategoryById(id);
    if (!cat) throw AppError.notFound("Category not found");
    return cat;
  },

  async createCategory(data) {
    return programRepository.createCategory(data);
  },

  async updateCategory(id, data) {
    const cat = await programRepository.updateCategory(id, data);
    if (!cat) throw AppError.notFound("Category not found");
    return cat;
  },

  async deleteCategory(id) {
    const cat = await programRepository.findCategoryById(id);
    if (!cat) throw AppError.notFound("Category not found");
    await programRepository.deleteCategory(id);
  },

  // ----- programs -----
  async list(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    const { rows, total } = await programRepository.list({
      search: query.search?.trim() || null,
      status: query.status || null,
      categoryId: query.categoryId || null,
      limit,
      offset,
    });

    return {
      data: rows,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  },

  async getById(id) {
    const program = await programRepository.findById(id);
    if (!program) throw AppError.notFound("Program not found");
    return program;
  },

  async create(data, userId) {
    const existing = await programRepository.findByCode(data.code);
    if (existing)
      throw AppError.conflict("A program with this code already exists");

    const program = await programRepository.create({
      name: data.name,
      code: data.code,
      description: data.description ?? null,
      objectives: data.objectives ?? null,
      duration_weeks: data.duration_weeks ?? null,
      delivery_mode: data.delivery_mode ?? "hybrid",
      categoryIds: data.categoryIds,
      created_by: userId,
    });
    return this.getById(program.id);
  },

  async update(id, data) {
    const existing = await programRepository.findById(id);
    if (!existing) throw AppError.notFound("Program not found");

    if (data.code && data.code !== existing.code) {
      const codeTaken = await programRepository.findByCode(data.code);
      if (codeTaken)
        throw AppError.conflict("A program with this code already exists");
    }

    await programRepository.update(id, {
      name: data.name,
      code: data.code,
      description: data.description,
      objectives: data.objectives,
      duration_weeks: data.duration_weeks,
      delivery_mode: data.delivery_mode,
      categoryIds: data.categoryIds,
    });
    return this.getById(id);
  },

  async setStatus(id, status) {
    const program = await programRepository.setStatus(id, status);
    if (!program) throw AppError.notFound("Program not found");
    return this.getById(id);
  },

  // async delete(id) {
  //   const existing = await programRepository.findById(id);
  //   if (!existing) throw AppError.notFound("Program not found");
  //   if (existing.status === "published") {
  //     throw AppError.badRequest(
  //       "Cannot delete a published program. Unpublish it first.",
  //     );
  //   }
  //   await programRepository.deleteById(id);
  // },
  async delete(id) {
    const existing = await programRepository.findById(id);
    if (!existing) throw AppError.notFound("Program not found");

    // Instead of blocking, we cascade delete everything
    await programRepository.hardDelete(id);
  },
};
