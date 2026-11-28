import { api } from "./api.js";

const toQuery = (params = {}) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const financeService = {
  // fee structures
  listFeeStructures: (programId) =>
    api.get(`/programs/${programId}/fee-structures`),
  createFeeStructure: (programId, payload) =>
    api.post(`/programs/${programId}/fee-structures`, payload),
  updateFeeStructure: (id, payload) =>
    api.patch(`/finance/fee-structures/${id}`, payload),
  deleteFeeStructure: (id) => api.delete(`/finance/fee-structures/${id}`),

  // invoices
  listInvoices: (params = {}) => api.get(`/finance/invoices${toQuery(params)}`),
  getInvoice: (id) => api.get(`/finance/invoices/${id}`),
  createInvoice: (payload) => api.post("/finance/invoices", payload),
  voidInvoice: (id, reason) =>
    api.post(`/finance/invoices/${id}/void`, { reason }),

  // payments
  listPayments: (params = {}) => api.get(`/finance/payments${toQuery(params)}`),
  getPayment: (id) => api.get(`/finance/payments/${id}`),
  recordPayment: (payload) => api.post("/finance/payments", payload),

  // refunds
  listRefunds: (params = {}) => api.get(`/finance/refunds${toQuery(params)}`),
  requestRefund: (payload) => api.post("/finance/refunds", payload),
  updateRefundStatus: (id, status) =>
    api.patch(`/finance/refunds/${id}`, { status }),

  // reports
  financialSummary: (params = {}) =>
    api.get(`/finance/reports/summary${toQuery(params)}`),
  studentStatement: (userId) => api.get(`/finance/reports/statement/${userId}`),

  // students list for finance
  listEnrolledStudents: () => api.get("/finance/students"),

  // student self-service
  myInvoices: () => api.get("/learning/my-finance/invoices"),
  myPayments: () => api.get("/learning/my-finance/payments"),
  myStatement: () => api.get("/learning/my-finance/statement"),
};
