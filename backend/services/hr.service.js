import {
  departmentRepository,
  employeeRepository,
  leaveRepository,
} from "../repositories/hr.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";

export const departmentService = {
  async list() {
    return departmentRepository.list();
  },
  async getById(id) {
    const d = await departmentRepository.findById(id);
    if (!d) throw AppError.notFound("Department not found");
    return d;
  },
  async create(data) {
    try {
      return await departmentRepository.create(data);
    } catch (err) {
      if (err.code === "23505")
        throw AppError.conflict("Department name or code already exists");
      throw err;
    }
  },
  async update(id, data) {
    const d = await departmentRepository.findById(id);
    if (!d) throw AppError.notFound("Department not found");
    return departmentRepository.update(id, data);
  },
  async delete(id) {
    const d = await departmentRepository.findById(id);
    if (!d) throw AppError.notFound("Department not found");
    await departmentRepository.delete(id);
  },
};

export const employeeService = {
  async list(query) {
    return employeeRepository.list({
      departmentId: query.departmentId || undefined,
      status: query.status || undefined,
      search: query.search?.trim() || undefined,
    });
  },
  async getById(id) {
    const e = await employeeRepository.findById(id);
    if (!e) throw AppError.notFound("Employee not found");
    return e;
  },
  async create(data) {
    const user = await userRepository.findById(data.user_id);
    if (!user) throw AppError.notFound("User not found");

    const existing = await employeeRepository.findByUserId(data.user_id);
    if (existing) throw AppError.conflict("User is already an employee");

    try {
      return await employeeRepository.create(data);
    } catch (err) {
      if (err.code === "23505")
        throw AppError.conflict("Employee number already exists");
      throw err;
    }
  },
  async update(id, data) {
    const e = await employeeRepository.findById(id);
    if (!e) throw AppError.notFound("Employee not found");
    return employeeRepository.update(id, data);
  },
  async delete(id) {
    const e = await employeeRepository.findById(id);
    if (!e) throw AppError.notFound("Employee not found");
    await employeeRepository.delete(id);
  },
};

export const leaveService = {
  async listMine(userId) {
    const employee = await employeeRepository.findByUserId(userId);
    if (!employee) throw AppError.notFound("You are not an employee");
    return leaveRepository.listForEmployee(employee.id);
  },
  async listAll(query) {
    return leaveRepository.listAll({ status: query.status || undefined });
  },
  async getById(id) {
    const lr = await leaveRepository.findById(id);
    if (!lr) throw AppError.notFound("Leave request not found");
    return lr;
  },
  async request(userId, data) {
    const employee = await employeeRepository.findByUserId(userId);
    if (!employee) throw AppError.forbidden("Only employees can request leave");
    return leaveRepository.create({ employee_id: employee.id, ...data });
  },
  async review(id, data, reviewerUserId) {
    const lr = await leaveRepository.findById(id);
    if (!lr) throw AppError.notFound("Leave request not found");
    if (lr.status !== "pending")
      throw AppError.badRequest(`Request is already ${lr.status}`);
    return leaveRepository.review(id, {
      status: data.status,
      reviewed_by_user_id: reviewerUserId,
      review_notes: data.review_notes,
    });
  },
};
