import { financeService } from "../services/finance.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const financeController = {
  // ---------- FEE STRUCTURES ----------
  createFeeStructure: asyncHandler(async (req, res) => {
    const fs = await financeService.createFeeStructure(
      req.params.programId,
      req.body,
    );
    return sendSuccess(res, { status: 201, data: fs });
  }),

  listFeeStructures: asyncHandler(async (req, res) => {
    const list = await financeService.listFeeStructures(req.params.programId);
    return sendSuccess(res, { data: list });
  }),

  updateFeeStructure: asyncHandler(async (req, res) => {
    const fs = await financeService.updateFeeStructure(req.params.id, req.body);
    return sendSuccess(res, { data: fs });
  }),

  deleteFeeStructure: asyncHandler(async (req, res) => {
    await financeService.deleteFeeStructure(req.params.id);
    return res.status(204).send();
  }),

  // ---------- INVOICES ----------
  createInvoice: asyncHandler(async (req, res) => {
    const inv = await financeService.createInvoiceManually(
      req.body,
      req.user.sub,
    );
    return sendSuccess(res, { status: 201, data: inv });
  }),

  getInvoice: asyncHandler(async (req, res) => {
    const inv = await financeService.getInvoice(req.params.id);
    return sendSuccess(res, { data: inv });
  }),

  listInvoices: asyncHandler(async (req, res) => {
    const list = await financeService.listInvoices(req.query);
    return sendSuccess(res, { data: list });
  }),

  voidInvoice: asyncHandler(async (req, res) => {
    const inv = await financeService.voidInvoice(
      req.params.id,
      req.body.reason,
    );
    return sendSuccess(res, { data: inv });
  }),

  markOverdue: asyncHandler(async (req, res) => {
    const count = await financeService.markOverdueInvoices();
    return sendSuccess(res, { data: { marked_overdue: count } });
  }),

  // ---------- PAYMENTS ----------
  recordPayment: asyncHandler(async (req, res) => {
    const p = await financeService.recordPayment(req.body, req.user.sub);
    return sendSuccess(res, { status: 201, data: p });
  }),

  getPayment: asyncHandler(async (req, res) => {
    const p = await financeService.getPayment(req.params.id);
    return sendSuccess(res, { data: p });
  }),

  listPayments: asyncHandler(async (req, res) => {
    const list = await financeService.listPayments(req.query);
    return sendSuccess(res, { data: list });
  }),

  // ---------- REFUNDS ----------
  requestRefund: asyncHandler(async (req, res) => {
    const r = await financeService.requestRefund(req.body, req.user.sub);
    return sendSuccess(res, { status: 201, data: r });
  }),

  updateRefund: asyncHandler(async (req, res) => {
    const r = await financeService.updateRefundStatus(
      req.params.id,
      req.body.status,
      req.user.sub,
    );
    return sendSuccess(res, { data: r });
  }),

  listRefunds: asyncHandler(async (req, res) => {
    const list = await financeService.listRefunds(req.query);
    return sendSuccess(res, { data: list });
  }),

  // ---------- REPORTS ----------
  financialSummary: asyncHandler(async (req, res) => {
    const summary = await financeService.financialSummary(req.query);
    return sendSuccess(res, { data: summary });
  }),

  studentStatement: asyncHandler(async (req, res) => {
    const stmt = await financeService.studentStatement(req.params.userId);
    return sendSuccess(res, { data: stmt });
  }),
};

export const studentFinanceController = {
  myInvoices: asyncHandler(async (req, res) => {
    const list = await financeService.listInvoices({ userId: req.user.sub });
    return sendSuccess(res, { data: list });
  }),

  myPayments: asyncHandler(async (req, res) => {
    const list = await financeService.listPayments({ userId: req.user.sub });
    return sendSuccess(res, { data: list });
  }),

  myStatement: asyncHandler(async (req, res) => {
    const stmt = await financeService.studentStatement(req.user.sub);
    return sendSuccess(res, { data: stmt });
  }),
};
