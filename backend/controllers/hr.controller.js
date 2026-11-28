import {
  departmentService,
  employeeService,
  leaveService,
} from "../services/hr.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const departmentController = {
  list: asyncHandler(async (_req, res) =>
    sendSuccess(res, { data: await departmentService.list() }),
  ),
  getById: asyncHandler(async (req, res) =>
    sendSuccess(res, { data: await departmentService.getById(req.params.id) }),
  ),
  create: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      status: 201,
      data: await departmentService.create(req.body),
    }),
  ),
  update: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      data: await departmentService.update(req.params.id, req.body),
    }),
  ),
  delete: asyncHandler(async (req, res) => {
    await departmentService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const employeeController = {
  list: asyncHandler(async (req, res) =>
    sendSuccess(res, { data: await employeeService.list(req.query) }),
  ),
  getById: asyncHandler(async (req, res) =>
    sendSuccess(res, { data: await employeeService.getById(req.params.id) }),
  ),
  create: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      status: 201,
      data: await employeeService.create(req.body),
    }),
  ),
  update: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      data: await employeeService.update(req.params.id, req.body),
    }),
  ),
  delete: asyncHandler(async (req, res) => {
    await employeeService.delete(req.params.id);
    return res.status(204).send();
  }),
};

export const leaveController = {
  listMine: asyncHandler(async (req, res) =>
    sendSuccess(res, { data: await leaveService.listMine(req.user.sub) }),
  ),
  listAll: asyncHandler(async (req, res) =>
    sendSuccess(res, { data: await leaveService.listAll(req.query) }),
  ),
  getById: asyncHandler(async (req, res) =>
    sendSuccess(res, { data: await leaveService.getById(req.params.id) }),
  ),
  request: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      status: 201,
      data: await leaveService.request(req.user.sub, req.body),
    }),
  ),
  review: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      data: await leaveService.review(req.params.id, req.body, req.user.sub),
    }),
  ),
};
