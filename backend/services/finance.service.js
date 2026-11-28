import { financeRepository } from "../repositories/finance.repository.js";
import { programRepository } from "../repositories/program.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";

export const financeService = {
  // ============ FEE STRUCTURES ============
  async createFeeStructure(programId, data) {
    const program = await programRepository.findById(programId);
    if (!program) throw AppError.notFound("Program not found");

    // Sum of items must equal total
    const itemSum = (data.items ?? []).reduce(
      (s, i) => s + Number(i.amount),
      0,
    );
    if (Math.abs(itemSum - Number(data.total_amount)) > 0.01) {
      throw AppError.badRequest(
        `Sum of item amounts (${itemSum}) must equal total_amount (${data.total_amount})`,
      );
    }

    return financeRepository.createFeeStructure({
      program_id: programId,
      ...data,
    });
  },

  async listFeeStructures(programId) {
    const program = await programRepository.findById(programId);
    if (!program) throw AppError.notFound("Program not found");
    return financeRepository.listFeeStructures(programId);
  },

  async updateFeeStructure(id, data) {
    const fs = await financeRepository.findFeeStructureById(id);
    if (!fs) throw AppError.notFound("Fee structure not found");
    return financeRepository.updateFeeStructure(id, data);
  },

  async deleteFeeStructure(id) {
    const fs = await financeRepository.findFeeStructureById(id);
    if (!fs) throw AppError.notFound("Fee structure not found");
    await financeRepository.deleteFeeStructure(id);
  },

  // ============ INVOICES ============
  async createInvoiceForEnrollment(
    userId,
    programId,
    batchId,
    enrollmentId,
    createdBy,
  ) {
    const fs = await financeRepository.findActiveFeeStructure(programId);
    if (!fs) {
      // No fee structure → no invoice (free program)
      return null;
    }

    const items = fs.items.map((item) => ({
      description: item.description,
      quantity: 1,
      unit_price: Number(item.amount),
      line_total: Number(item.amount),
      fee_structure_item_id: item.id,
    }));

    const subtotal = items.reduce((s, i) => s + i.line_total, 0);
    const total = subtotal;

    const invoice = await financeRepository.createInvoice({
      user_id: userId,
      program_id: programId,
      batch_id: batchId,
      student_enrollment_id: enrollmentId,
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // net 30
      currency: fs.currency,
      subtotal,
      discount_amount: 0,
      tax_amount: 0,
      total_amount: total,
      notes: `Enrollment invoice for ${fs.name}`,
      created_by: createdBy,
      items,
    });

    // Fire notification to student (fire-and-forget)
    (async () => {
      try {
        const { notificationService } =
          await import("./notification.service.js");
        await notificationService.notify({
          userId,
          type: "invoice_issued",
          data: {
            invoiceNumber: invoice.invoice_number,
            amount: Number(invoice.total_amount).toLocaleString(),
            currency: invoice.currency,
            dueDate: invoice.due_date
              ? new Date(invoice.due_date).toLocaleDateString()
              : null,
          },
        });
      } catch (err) {
        console.error("[notify] invoice_issued failed:", err.message);
      }
    })();

    return invoice;
  },

  async createInvoiceManually(data, createdBy) {
    const user = await userRepository.findById(data.user_id);
    if (!user) throw AppError.notFound("User not found");

    const items = (data.items ?? []).map((i) => ({
      ...i,
      line_total: Number(i.quantity ?? 1) * Number(i.unit_price),
    }));
    const subtotal = items.reduce((s, i) => s + i.line_total, 0);
    const discount = Number(data.discount_amount ?? 0);
    const tax = Number(data.tax_amount ?? 0);
    const total = subtotal - discount + tax;

    if (total < 0) throw AppError.badRequest("Total cannot be negative");

    return financeRepository.createInvoice({
      ...data,
      subtotal,
      discount_amount: discount,
      tax_amount: tax,
      total_amount: total,
      created_by: createdBy,
      items,
    });
  },

  async getInvoice(id) {
    const inv = await financeRepository.findInvoiceById(id);
    if (!inv) throw AppError.notFound("Invoice not found");
    return inv;
  },

  async listInvoices(query) {
    return financeRepository.listInvoices(query);
  },

  async voidInvoice(id, reason) {
    const inv = await financeRepository.findInvoiceById(id);
    if (!inv) throw AppError.notFound("Invoice not found");
    if (inv.status === "paid")
      throw AppError.badRequest("Cannot void a paid invoice");
    if (inv.amount_paid > 0) {
      throw AppError.badRequest(
        "Cannot void an invoice with payments. Refund first.",
      );
    }
    const updated = await financeRepository.voidInvoice(id, reason);
    if (!updated)
      throw AppError.badRequest("Invoice cannot be voided in current state");
    return financeRepository.findInvoiceById(id);
  },

  async markOverdueInvoices() {
    // Could be called by a cron job
    const { query } = await import("../config/db.js");
    const result = await query(
      `UPDATE invoices
          SET status = 'overdue', updated_at = NOW()
        WHERE status IN ('issued','partially_paid')
          AND due_date IS NOT NULL
          AND due_date < CURRENT_DATE`,
    );
    return result.rowCount;
  },

  // ============ PAYMENTS ============
  async recordPayment(
    {
      user_id,
      amount,
      payment_method,
      payment_date,
      external_reference,
      notes,
      allocations,
    },
    receivedBy,
  ) {
    const user = await userRepository.findById(user_id);
    if (!user) throw AppError.notFound("User not found");

    if (Number(amount) <= 0)
      throw AppError.badRequest("Amount must be positive");

    // Validate allocations sum to <= payment amount
    const allocSum = (allocations ?? []).reduce(
      (s, a) => s + Number(a.amount),
      0,
    );
    if (allocSum > Number(amount) + 0.01) {
      throw AppError.badRequest("Allocations exceed payment amount");
    }

    const payment = await financeRepository.createPayment({
      user_id,
      amount: Number(amount),
      payment_method,
      payment_date,
      received_by: receivedBy,
      external_reference,
      notes,
    });

    // Apply allocations
    if (allocations?.length) {
      for (const alloc of allocations) {
        const invoice = await financeRepository.findInvoiceById(
          alloc.invoice_id,
        );
        if (!invoice)
          throw AppError.notFound(`Invoice ${alloc.invoice_id} not found`);
        if (invoice.user_id !== user_id) {
          throw AppError.badRequest("Invoice does not belong to this user");
        }
        if (invoice.status === "voided") {
          throw AppError.badRequest("Cannot allocate to a voided invoice");
        }
        await financeRepository.allocatePayment({
          payment_id: payment.id,
          invoice_id: alloc.invoice_id,
          allocated_amount: Number(alloc.amount),
        });
      }
    }

    // Fire notification to student (fire-and-forget)
    (async () => {
      try {
        const { notificationService } =
          await import("./notification.service.js");
        await notificationService.notify({
          userId: user_id,
          type: "payment_received",
          data: {
            paymentReference: payment.payment_reference,
            amount: Number(payment.amount).toLocaleString(),
            currency: payment.currency,
          },
        });
      } catch (err) {
        console.error("[notify] payment_received failed:", err.message);
      }
    })();

    return financeRepository.findPaymentById(payment.id);
  },

  async getPayment(id) {
    const p = await financeRepository.findPaymentById(id);
    if (!p) throw AppError.notFound("Payment not found");
    return p;
  },

  async listPayments(query) {
    return financeRepository.listPayments(query);
  },

  // ============ REFUNDS ============
  async requestRefund({ payment_id, amount, reason }, requestedBy) {
    const payment = await financeRepository.findPaymentById(payment_id);
    if (!payment) throw AppError.notFound("Payment not found");
    if (!["confirmed"].includes(payment.status)) {
      throw AppError.badRequest(`Cannot refund a ${payment.status} payment`);
    }
    if (Number(amount) > Number(payment.amount)) {
      throw AppError.badRequest("Refund exceeds payment amount");
    }

    return financeRepository.createRefund({
      payment_id,
      amount: Number(amount),
      reason,
      requested_by: requestedBy,
    });
  },

  async updateRefundStatus(id, status, approverId) {
    const r = await financeRepository.findRefundById(id);
    if (!r) throw AppError.notFound("Refund not found");
    if (!["approved", "rejected", "processed", "cancelled"].includes(status)) {
      throw AppError.badRequest("Invalid refund status");
    }

    const updated = await financeRepository.updateRefundStatus(id, {
      status,
      approved_by: approverId,
    });

    if (status === "processed") {
      // Mark related payment as refunded
      await financeRepository.markPaymentRefunded(r.payment_id);

      // Log refund transaction
      const { query } = await import("../config/db.js");
      await query(
        `INSERT INTO financial_transactions
           (transaction_type, reference_type, reference_id, amount, currency, description, recorded_by)
         VALUES ('refund', 'refund', $1, $2, 'ETB', $3, $4)`,
        [r.id, r.amount, `Refund ${r.refund_reference}`, approverId],
      );
    }

    return financeRepository.findRefundById(id);
  },

  async listRefunds(query) {
    return financeRepository.listRefunds(query);
  },

  // ============ REPORTS ============
  async financialSummary(query) {
    return financeRepository.financialSummary({
      from: query.from,
      to: query.to,
    });
  },

  async studentStatement(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");
    const data = await financeRepository.studentStatement(userId);
    return {
      user: {
        id: user.id,
        email: user.email,
        name: `${user.first_name} ${user.last_name}`,
      },
      ...data,
    };
  },
};
