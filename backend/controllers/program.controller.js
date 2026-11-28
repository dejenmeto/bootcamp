import { programService } from "../services/program.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const programController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await programService.list(req.query);
    return sendSuccess(res, { data, meta });
  }),

  getById: asyncHandler(async (req, res) => {
    const program = await programService.getById(req.params.id);
    return sendSuccess(res, { data: program });
  }),
  getPublicPrograms: asyncHandler(async (req, res) => {
    // Re-use the list method but force status to 'published'
    const query = {
      ...req.query,
      status: "published",
      limit: req.query.limit || 20,
    };
    const { data } = await programService.list(query);

    // Strip out internal fields (like created_by, published_at) before sending
    const safeData = data.map((p) => ({
      id: p.id,
      name: p.name,
      code: p.code,
      description: p.description,
      duration_weeks: p.duration_weeks,
      delivery_mode: p.delivery_mode,
      categories: p.categories,
    }));

    return sendSuccess(res, { data: safeData });
  }),
  create: asyncHandler(async (req, res) => {
    const program = await programService.create(req.body, req.user.sub);
    return sendSuccess(res, { status: 201, data: program });
  }),

  update: asyncHandler(async (req, res) => {
    const program = await programService.update(req.params.id, req.body);
    return sendSuccess(res, { data: program });
  }),

  setStatus: asyncHandler(async (req, res) => {
    const program = await programService.setStatus(
      req.params.id,
      req.body.status,
    );
    return sendSuccess(res, { data: program });
  }),

  delete: asyncHandler(async (req, res) => {
    await programService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const categoryController = {
  list: asyncHandler(async (_req, res) => {
    const cats = await programService.listCategories();
    return sendSuccess(res, { data: cats });
  }),

  getById: asyncHandler(async (req, res) => {
    const cat = await programService.getCategoryById(req.params.id);
    return sendSuccess(res, { data: cat });
  }),

  create: asyncHandler(async (req, res) => {
    const cat = await programService.createCategory(req.body);
    return sendSuccess(res, { status: 201, data: cat });
  }),

  update: asyncHandler(async (req, res) => {
    const cat = await programService.updateCategory(req.params.id, req.body);
    return sendSuccess(res, { data: cat });
  }),

  delete: asyncHandler(async (req, res) => {
    await programService.deleteCategory(req.params.id);
    return res.status(204).send();
  }),
};
