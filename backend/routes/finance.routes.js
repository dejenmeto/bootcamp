import { Router } from "express";
import {
  financeController,
  studentFinanceController,
} from "../controllers/finance.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  createFeeStructureSchema,
  updateFeeStructureSchema,
  createInvoiceSchema,
  voidInvoiceSchema,
  recordPaymentSchema,
  requestRefundSchema,
  updateRefundStatusSchema,
} from "../validators/finance.validator.js";

const ADMIN = authorize("super_admin", "accountant");

// Fee structures under a program
const programFeeRouter = Router({ mergeParams: true });
programFeeRouter.use(authenticate);
programFeeRouter.get("/", financeController.listFeeStructures);
programFeeRouter.post(
  "/",
  ADMIN,
  validate(createFeeStructureSchema),
  financeController.createFeeStructure,
);

// Admin-facing finance routes
const financeRouter = Router();
financeRouter.use(authenticate);
financeRouter.use(ADMIN);

financeRouter.patch(
  "/fee-structures/:id",
  validate(updateFeeStructureSchema),
  financeController.updateFeeStructure,
);
financeRouter.delete(
  "/fee-structures/:id",
  financeController.deleteFeeStructure,
);

financeRouter.post(
  "/invoices",
  validate(createInvoiceSchema),
  financeController.createInvoice,
);
financeRouter.get("/invoices", financeController.listInvoices);
financeRouter.get("/invoices/:id", financeController.getInvoice);
financeRouter.post(
  "/invoices/:id/void",
  validate(voidInvoiceSchema),
  financeController.voidInvoice,
);
financeRouter.post("/invoices/mark-overdue", financeController.markOverdue);

financeRouter.post(
  "/payments",
  validate(recordPaymentSchema),
  financeController.recordPayment,
);
financeRouter.get("/payments", financeController.listPayments);
financeRouter.get("/payments/:id", financeController.getPayment);

financeRouter.post(
  "/refunds",
  validate(requestRefundSchema),
  financeController.requestRefund,
);
financeRouter.get("/refunds", financeController.listRefunds);
financeRouter.patch(
  "/refunds/:id",
  validate(updateRefundStatusSchema),
  financeController.updateRefund,
);

financeRouter.get("/reports/summary", financeController.financialSummary);
financeRouter.get(
  "/reports/statement/:userId",
  financeController.studentStatement,
);

// Student-facing
const myFinanceRouter = Router();
myFinanceRouter.use(authenticate);
myFinanceRouter.get("/invoices", studentFinanceController.myInvoices);
myFinanceRouter.get("/payments", studentFinanceController.myPayments);
myFinanceRouter.get("/statement", studentFinanceController.myStatement);

export { programFeeRouter, financeRouter, myFinanceRouter };
