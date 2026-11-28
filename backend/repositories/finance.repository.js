import { query, withTransaction } from "../config/db.js";

export const financeRepository = {
  // ============ FEE STRUCTURES ============
  async createFeeStructure({
    program_id,
    name,
    description,
    currency,
    total_amount,
    effective_from,
    effective_to,
    items,
  }) {
    return withTransaction(async (client) => {
      const {
        rows: [fs],
      } = await client.query(
        `INSERT INTO fee_structures
           (program_id, name, description, currency, total_amount, effective_from, effective_to)
         VALUES ($1, $2, $3, COALESCE($4, 'ETB'), $5, $6, $7)
         RETURNING *`,
        [
          program_id,
          name,
          description,
          currency,
          total_amount,
          effective_from,
          effective_to,
        ],
      );

      let seq = 1;
      for (const item of items ?? []) {
        await client.query(
          `INSERT INTO fee_structure_items
             (fee_structure_id, description, amount, sequence_number)
           VALUES ($1, $2, $3, $4)`,
          [fs.id, item.description, item.amount, seq],
        );
        seq++;
      }

      return this.findFeeStructureById(fs.id, client);
    });
  },

  async findFeeStructureById(id, client = null) {
    const runner = client ?? { query };
    const {
      rows: [fs],
    } = await runner.query("SELECT * FROM fee_structures WHERE id = $1", [id]);
    if (!fs) return null;
    const { rows: items } = await runner.query(
      "SELECT * FROM fee_structure_items WHERE fee_structure_id = $1 ORDER BY sequence_number",
      [id],
    );
    return { ...fs, items };
  },

  async listFeeStructures(programId) {
    const { rows } = await query(
      `SELECT fs.*,
         (SELECT COUNT(*)::int FROM fee_structure_items i
            WHERE i.fee_structure_id = fs.id) AS item_count
       FROM fee_structures fs
       WHERE fs.program_id = $1 AND fs.status = 'active'
       ORDER BY fs.created_at DESC`,
      [programId],
    );
    return rows;
  },

  async findActiveFeeStructure(programId) {
    const {
      rows: [fs],
    } = await query(
      `SELECT * FROM fee_structures
        WHERE program_id = $1 AND status = 'active'
          AND (effective_from IS NULL OR effective_from <= CURRENT_DATE)
          AND (effective_to IS NULL OR effective_to >= CURRENT_DATE)
        ORDER BY created_at DESC
        LIMIT 1`,
      [programId],
    );
    if (!fs) return null;
    const { rows: items } = await query(
      "SELECT * FROM fee_structure_items WHERE fee_structure_id = $1 ORDER BY sequence_number",
      [fs.id],
    );
    return { ...fs, items };
  },

  async updateFeeStructure(
    id,
    { name, description, total_amount, status, effective_from, effective_to },
  ) {
    const {
      rows: [row],
    } = await query(
      `UPDATE fee_structures
          SET name = COALESCE($2, name),
              description = COALESCE($3, description),
              total_amount = COALESCE($4, total_amount),
              status = COALESCE($5::varchar, status),
              effective_from = COALESCE($6, effective_from),
              effective_to = COALESCE($7, effective_to),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        name,
        description,
        total_amount,
        status,
        effective_from,
        effective_to,
      ],
    );
    return row ?? null;
  },

  async deleteFeeStructure(id) {
    await query("DELETE FROM fee_structures WHERE id = $1", [id]);
  },

  // ============ INVOICES ============
  async generateInvoiceNumber() {
    const year = new Date().getFullYear();
    const {
      rows: [countRow],
    } = await query(
      `SELECT COUNT(*)::int + 1 AS next FROM invoices
        WHERE EXTRACT(YEAR FROM issue_date) = $1`,
      [year],
    );
    return `INV-${year}-${String(countRow.next).padStart(5, "0")}`;
  },

  async createInvoice({
    user_id,
    program_id,
    batch_id,
    student_enrollment_id,
    due_date,
    currency,
    subtotal,
    discount_amount,
    tax_amount,
    total_amount,
    notes,
    created_by,
    items,
    fee_structure_id,
  }) {
    return withTransaction(async (client) => {
      const invoiceNumber = await this.generateInvoiceNumber();

      const {
        rows: [inv],
      } = await client.query(
        `INSERT INTO invoices
           (user_id, program_id, batch_id, student_enrollment_id, invoice_number,
            due_date, currency, subtotal, discount_amount, tax_amount, total_amount,
            notes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'ETB'),
                 $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
          user_id,
          program_id,
          batch_id,
          student_enrollment_id,
          invoiceNumber,
          due_date,
          currency,
          subtotal,
          discount_amount,
          tax_amount,
          total_amount,
          notes,
          created_by,
        ],
      );

      let seq = 1;
      for (const item of items ?? []) {
        await client.query(
          `INSERT INTO invoice_items
             (invoice_id, description, quantity, unit_price, line_total, fee_structure_item_id)
           VALUES ($1, $2, COALESCE($3, 1), $4, $5, $6)`,
          [
            inv.id,
            item.description,
            item.quantity,
            item.unit_price,
            item.line_total,
            item.fee_structure_item_id ?? null,
          ],
        );
        seq++;
      }

      return this.findInvoiceById(inv.id, client);
    });
  },

  async findInvoiceById(id, client = null) {
    const runner = client ?? { query };
    const {
      rows: [inv],
    } = await runner.query(
      `SELECT
         i.*,
         u.email AS user_email,
         up.first_name, up.last_name,
         p.name AS program_name, p.code AS program_code,
         b.name AS batch_name, b.batch_code
       FROM invoices i
       JOIN users u ON u.id = i.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN programs p ON p.id = i.program_id
       LEFT JOIN batches b ON b.id = i.batch_id
       WHERE i.id = $1`,
      [id],
    );
    if (!inv) return null;
    const { rows: items } = await runner.query(
      "SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY id",
      [id],
    );
    const { rows: allocations } = await runner.query(
      `SELECT pa.*, p.payment_reference, p.payment_method, p.payment_date
         FROM payment_allocations pa
         JOIN payments p ON p.id = pa.payment_id
        WHERE pa.invoice_id = $1
        ORDER BY pa.allocated_at`,
      [id],
    );
    return { ...inv, items, allocations };
  },

  async listInvoices({
    userId,
    status,
    batchId,
    programId,
    search,
    limit = 100,
    offset = 0,
  }) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (userId) {
      conditions.push(`i.user_id = $${i}`);
      values.push(userId);
      i++;
    }
    if (status) {
      conditions.push(`i.status = $${i}`);
      values.push(status);
      i++;
    }
    if (batchId) {
      conditions.push(`i.batch_id = $${i}`);
      values.push(batchId);
      i++;
    }
    if (programId) {
      conditions.push(`i.program_id = $${i}`);
      values.push(programId);
      i++;
    }
    if (search) {
      conditions.push(
        `(i.invoice_number ILIKE $${i} OR u.email ILIKE $${i} OR up.first_name ILIKE $${i} OR up.last_name ILIKE $${i})`,
      );
      values.push(`%${search}%`);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT
         i.*,
         u.email AS user_email,
         up.first_name, up.last_name,
         p.name AS program_name,
         b.name AS batch_name
       FROM invoices i
       JOIN users u ON u.id = i.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN programs p ON p.id = i.program_id
       LEFT JOIN batches b ON b.id = i.batch_id
       ${where}
       ORDER BY i.created_at DESC
       LIMIT $${i} OFFSET $${i + 1}`,
      [...values, limit, offset],
    );
    return rows;
  },

  async updateInvoiceStatus(id, status) {
    const {
      rows: [row],
    } = await query(
      `UPDATE invoices SET status = $2::varchar, updated_at = NOW()
        WHERE id = $1 RETURNING *`,
      [id, status],
    );
    return row ?? null;
  },

  async voidInvoice(id, reason) {
    const {
      rows: [row],
    } = await query(
      `UPDATE invoices
          SET status = 'voided',
              notes = COALESCE(notes, '') || E'\n[voided] ' || $2,
              updated_at = NOW()
        WHERE id = $1 AND status NOT IN ('paid','voided','refunded')
        RETURNING *`,
      [id, reason],
    );
    return row ?? null;
  },

  // ============ PAYMENTS ============
  async generatePaymentReference() {
    const year = new Date().getFullYear();
    const {
      rows: [countRow],
    } = await query(
      `SELECT COUNT(*)::int + 1 AS next FROM payments
        WHERE EXTRACT(YEAR FROM payment_date) = $1`,
      [year],
    );
    return `PAY-${year}-${String(countRow.next).padStart(5, "0")}`;
  },

  async createPayment({
    user_id,
    amount,
    currency,
    payment_method,
    payment_date,
    received_by,
    external_reference,
    notes,
    status = "confirmed",
  }) {
    const ref = await this.generatePaymentReference();
    const {
      rows: [row],
    } = await query(
      `INSERT INTO payments
         (user_id, payment_reference, amount, currency, payment_method,
          payment_date, received_by, external_reference, status, notes)
       VALUES ($1, $2, $3, COALESCE($4, 'ETB'), $5, COALESCE($6, NOW()), $7, $8, $9, $10)
       RETURNING *`,
      [
        user_id,
        ref,
        amount,
        currency,
        payment_method,
        payment_date,
        received_by,
        external_reference,
        status,
        notes,
      ],
    );
    return row;
  },

  async findPaymentById(id) {
    const {
      rows: [p],
    } = await query(
      `SELECT p.*, u.email AS user_email, up.first_name, up.last_name
         FROM payments p
         JOIN users u ON u.id = p.user_id
         LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE p.id = $1`,
      [id],
    );
    if (!p) return null;
    const { rows: allocations } = await query(
      `SELECT pa.*, i.invoice_number
         FROM payment_allocations pa
         JOIN invoices i ON i.id = pa.invoice_id
        WHERE pa.payment_id = $1`,
      [id],
    );
    return { ...p, allocations };
  },

  async listPayments({ userId, status, method, limit = 100, offset = 0 }) {
    const conditions = [];
    const values = [];
    let i = 1;
    if (userId) {
      conditions.push(`p.user_id = $${i}`);
      values.push(userId);
      i++;
    }
    if (status) {
      conditions.push(`p.status = $${i}`);
      values.push(status);
      i++;
    }
    if (method) {
      conditions.push(`p.payment_method = $${i}`);
      values.push(method);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT
         p.*,
         u.email AS user_email,
         up.first_name, up.last_name
       FROM payments p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       ${where}
       ORDER BY p.payment_date DESC
       LIMIT $${i} OFFSET $${i + 1}`,
      [...values, limit, offset],
    );
    return rows;
  },

  // ============ ALLOCATIONS ============
  async allocatePayment({ payment_id, invoice_id, allocated_amount }) {
    return withTransaction(async (client) => {
      // Insert allocation
      const {
        rows: [alloc],
      } = await client.query(
        `INSERT INTO payment_allocations (payment_id, invoice_id, allocated_amount)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [payment_id, invoice_id, allocated_amount],
      );

      // Update invoice amount_paid
      const {
        rows: [invoice],
      } = await client.query(
        `UPDATE invoices
            SET amount_paid = amount_paid + $2,
                status = CASE
                  WHEN amount_paid + $2 >= total_amount THEN 'paid'
                  WHEN amount_paid + $2 > 0 THEN 'partially_paid'
                  ELSE status
                END,
                updated_at = NOW()
          WHERE id = $1
          RETURNING *`,
        [invoice_id, allocated_amount],
      );

      // Log income transaction
      await client.query(
        `INSERT INTO financial_transactions
           (transaction_type, reference_type, reference_id, amount, currency, description, recorded_by)
         VALUES ('income', 'payment', $1, $2, $3, $4, $5)`,
        [
          payment_id,
          allocated_amount,
          invoice?.currency ?? "ETB",
          `Payment allocation to invoice ${invoice?.invoice_number}`,
          null,
        ],
      );

      return { allocation: alloc, invoice };
    });
  },

  // ============ REFUNDS ============
  async createRefund({ payment_id, amount, reason, requested_by }) {
    const {
      rows: [countRow],
    } = await query(
      `SELECT COUNT(*)::int + 1 AS next FROM refunds WHERE EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW())`,
    );
    const refund_reference = `REF-${new Date().getFullYear()}-${String(countRow.next).padStart(4, "0")}`;

    const {
      rows: [row],
    } = await query(
      `INSERT INTO refunds (payment_id, refund_reference, amount, reason, requested_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [payment_id, refund_reference, amount, reason, requested_by],
    );
    return row;
  },

  async findRefundById(id) {
    const {
      rows: [r],
    } = await query(
      `SELECT r.*, p.payment_reference, p.amount AS payment_amount,
              u.email AS requester_email
         FROM refunds r
         JOIN payments p ON p.id = r.payment_id
         JOIN users u ON u.id = r.requested_by
        WHERE r.id = $1`,
      [id],
    );
    return r ?? null;
  },

  async updateRefundStatus(id, { status, approved_by }) {
    const processedAt = status === "processed" ? new Date() : null;
    const {
      rows: [row],
    } = await query(
      `UPDATE refunds
          SET status = $2::varchar,
              approved_by = COALESCE($3, approved_by),
              processed_at = COALESCE($4, processed_at)
        WHERE id = $1
        RETURNING *`,
      [id, status, approved_by, processedAt],
    );
    return row ?? null;
  },

  async listRefunds({ status, limit = 100, offset = 0 }) {
    const conditions = [];
    const values = [];
    let i = 1;
    if (status) {
      conditions.push(`r.status = $${i}`);
      values.push(status);
      i++;
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT r.*, p.payment_reference, p.amount AS payment_amount,
              u.email AS requester_email
         FROM refunds r
         JOIN payments p ON p.id = r.payment_id
         JOIN users u ON u.id = r.requested_by
       ${where}
        ORDER BY r.created_at DESC
        LIMIT $${i} OFFSET $${i + 1}`,
      [...values, limit, offset],
    );
    return rows;
  },

  async markPaymentRefunded(paymentId) {
    await query(`UPDATE payments SET status = 'refunded' WHERE id = $1`, [
      paymentId,
    ]);
  },

  // ============ REPORTS ============
  async financialSummary({ from, to }) {
    const {
      rows: [revenue],
    } = await query(
      `SELECT COALESCE(SUM(amount), 0)::numeric AS total
         FROM financial_transactions
        WHERE transaction_type = 'income'
          AND transaction_date >= COALESCE($1, CURRENT_DATE - INTERVAL '30 days')
          AND transaction_date <= COALESCE($2, CURRENT_DATE)`,
      [from, to],
    );

    const {
      rows: [refunds],
    } = await query(
      `SELECT COALESCE(SUM(amount), 0)::numeric AS total
         FROM refunds
        WHERE status = 'processed'
          AND processed_at::date >= COALESCE($1, CURRENT_DATE - INTERVAL '30 days')
          AND processed_at::date <= COALESCE($2, CURRENT_DATE)`,
      [from, to],
    );

    const {
      rows: [outstanding],
    } = await query(
      `SELECT COALESCE(SUM(total_amount - amount_paid), 0)::numeric AS total
         FROM invoices
        WHERE status IN ('issued','partially_paid','overdue')`,
    );

    return {
      period: { from: from ?? null, to: to ?? null },
      total_income: Number(revenue.total),
      total_refunds: Number(refunds.total),
      net_revenue: Number(revenue.total) - Number(refunds.total),
      outstanding_balance: Number(outstanding.total),
    };
  },

  async studentStatement(userId) {
    const { rows: invoices } = await query(
      `SELECT invoice_number, total_amount, amount_paid, status, issue_date, due_date, currency
         FROM invoices WHERE user_id = $1
         ORDER BY issue_date DESC`,
      [userId],
    );
    const { rows: payments } = await query(
      `SELECT payment_reference, amount, payment_method, payment_date, status, currency
         FROM payments WHERE user_id = $1
         ORDER BY payment_date DESC`,
      [userId],
    );
    return { invoices, payments };
  },
};
