import { api } from "./api.js";

const toQuery = (params = {}) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const hrService = {
  // departments
  listDepartments: () => api.get("/departments"),
  createDepartment: (payload) => api.post("/departments", payload),
  updateDepartment: (id, payload) => api.patch(`/departments/${id}`, payload),
  deleteDepartment: (id) => api.delete(`/departments/${id}`),

  // employees
  listEmployees: (params = {}) => api.get(`/employees${toQuery(params)}`),
  getEmployee: (id) => api.get(`/employees/${id}`),
  createEmployee: (payload) => api.post("/employees", payload),
  updateEmployee: (id, payload) => api.patch(`/employees/${id}`, payload),
  deleteEmployee: (id) => api.delete(`/employees/${id}`),

  // leave
  listMyLeave: () => api.get("/leave/mine"),
  listAllLeave: (params = {}) => api.get(`/leave${toQuery(params)}`),
  requestLeave: (payload) => api.post("/leave/requests", payload),
  reviewLeave: (id, payload) => api.patch(`/leave/${id}/review`, payload),
};
