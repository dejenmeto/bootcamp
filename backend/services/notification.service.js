import { notificationRepository } from "../repositories/notification.repository.js";
import { userRepository } from "../repositories/user.repository.js";
import { sendEmail, getProviderName } from "../config/email.js";
import { AppError } from "../utils/app-error.js";

/**
 * Template functions for each notification type.
 * Returns { subject, title, body, linkUrl }
 */
const TEMPLATES = {
  application_submitted: ({
    applicantName,
    programName,
    applicationNumber,
  }) => ({
    subject: `Application received: ${programName}`,
    title: "Application received",
    body: `Hi ${applicantName}, we've received your application (#${applicationNumber}) for ${programName}. We'll review it and get back to you soon.`,
    linkUrl: "/my-applications",
  }),

  application_approved: ({ programName }) => ({
    subject: `Welcome to ${programName}!`,
    title: "Application approved",
    body: `Congratulations! Your application to ${programName} was approved. You'll receive enrollment details and an invoice shortly.`,
    linkUrl: "/my-batches",
  }),

  application_rejected: ({ programName }) => ({
    subject: `Application update: ${programName}`,
    title: "Application update",
    body: `Thank you for applying to ${programName}. After careful review, we're unable to offer you a place in this cohort. We encourage you to apply again in the future.`,
    linkUrl: "/my-applications",
  }),

  enrollment_confirmed: ({ programName, batchName }) => ({
    subject: `You're enrolled in ${programName}!`,
    title: "Enrollment confirmed",
    body: `You've been enrolled in the ${batchName} batch of ${programName}. Log in to access your curriculum.`,
    linkUrl: "/my-batches",
  }),

  assessment_assigned: ({ assessmentName, dueDate }) => ({
    subject: `New assessment: ${assessmentName}`,
    title: "New assessment assigned",
    body: `You have a new assessment: ${assessmentName}.${dueDate ? ` Due by ${dueDate}.` : ""}`,
    linkUrl: "/my-batches",
  }),

  assessment_graded: ({ assessmentName, score, passed }) => ({
    subject: `Assessment graded: ${assessmentName}`,
    title: passed ? "Assessment passed!" : "Assessment graded",
    body: `Your submission for ${assessmentName} was graded. Score: ${score}. ${passed ? "You passed!" : "Review the feedback and try again if you have attempts remaining."}`,
    linkUrl: "/my-batches",
  }),

  session_scheduled: ({ sessionTitle, startsAt, batchName }) => ({
    subject: `Live session scheduled: ${sessionTitle}`,
    title: "Live session scheduled",
    body: `A live session "${sessionTitle}" has been scheduled for ${new Date(startsAt).toLocaleString()} in ${batchName}.`,
    linkUrl: "/my-sessions",
  }),

  invoice_issued: ({ invoiceNumber, amount, currency, dueDate }) => ({
    subject: `New invoice: ${invoiceNumber}`,
    title: "New invoice",
    body: `Invoice ${invoiceNumber} for ${currency} ${amount} has been issued.${dueDate ? ` Due by ${dueDate}.` : ""}`,
    linkUrl: "/learning/my-finance",
  }),

  payment_received: ({ paymentReference, amount, currency }) => ({
    subject: `Payment received: ${paymentReference}`,
    title: "Payment received",
    body: `We've received your payment of ${currency} ${amount} (reference: ${paymentReference}). Thank you!`,
    linkUrl: "/learning/my-finance",
  }),

  certificate_issued: ({ certificateNumber, programName }) => ({
    subject: `Your certificate for ${programName} is ready!`,
    title: "Certificate issued 🎉",
    body: `Congratulations on completing ${programName}! Your certificate (${certificateNumber}) is ready to download.`,
    linkUrl: "/learning/my-certificates",
  }),

  phase_unlocked: ({ phaseName, batchName }) => ({
    subject: `New phase unlocked: ${phaseName}`,
    title: "Phase unlocked",
    body: `You've unlocked the next phase "${phaseName}" in ${batchName}. Keep up the great work!`,
    linkUrl: "/my-batches",
  }),
};

/**
 * Render the body as plain-text email + HTML.
 */
function renderEmail({ title, body, linkUrl }, baseUrl = "") {
  const fullLink = linkUrl ? `${baseUrl}${linkUrl}` : null;

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:8px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
    <h1 style="margin:0 0 16px;font-size:20px;font-weight:600;color:#0f172a;">${title}</h1>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">${body}</p>
    ${
      fullLink
        ? `
    <a href="${fullLink}" style="display:inline-block;padding:10px 20px;background:#1e40af;color:#ffffff;text-decoration:none;border-radius:6px;font-size:14px;font-weight:500;">View on EBMS</a>
    `
        : ""
    }
    <p style="margin:32px 0 0;font-size:12px;color:#94a3b8;">This is an automated notification from EBMS Bootcamp.</p>
  </div>
</body>
</html>`;

  const text = `${title}\n\n${body}\n\n${fullLink ? `View: ${fullLink}` : ""}\n\n---\nEBMS Bootcamp`;

  return { html, text };
}

export const notificationService = {
  /**
   * Send a notification to a user. Handles in-app insert + email dispatch.
   */
  async notify({ userId, type, data = {}, baseUrl = "" }) {
    const template = TEMPLATES[type];
    if (!template) {
      console.warn(`[notification] no template for type "${type}"`);
      return null;
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      console.warn(`[notification] user ${userId} not found`);
      return null;
    }

    const rendered = template(data);
    const prefs = await notificationRepository.getPreference(userId, type);

    // In-app notification
    let notification = null;
    if (prefs.in_app_enabled) {
      notification = await notificationRepository.create({
        userId,
        notificationType: type,
        title: rendered.title,
        body: rendered.body,
        linkUrl: rendered.linkUrl,
        metadata: data,
      });
    }

    // Email
    if (prefs.email_enabled && user.email) {
      try {
        const { html, text } = renderEmail(rendered, baseUrl);
        const provider = await getProviderName();
        const result = await sendEmail({
          to: user.email,
          subject: rendered.subject,
          html,
          text,
        });
        await notificationRepository.createEmailDelivery({
          notificationId: notification?.id ?? null,
          recipientEmail: user.email,
          subject: rendered.subject,
          provider,
          status: result.status === "sent" ? "sent" : "failed",
          externalId: result.id,
          error: null,
        });
      } catch (err) {
        console.error(
          `[notification] email send failed for ${type}:`,
          err.message,
        );
        await notificationRepository.createEmailDelivery({
          notificationId: notification?.id ?? null,
          recipientEmail: user.email,
          subject: rendered.subject,
          provider: await getProviderName(),
          status: "failed",
          error: err.message,
        });
      }
    }

    return notification;
  },

  /**
   * Notify multiple users (e.g., all students in a batch).
   */
  async notifyMany({ userIds, type, data, baseUrl }) {
    const results = [];
    for (const userId of userIds) {
      try {
        const n = await this.notify({ userId, type, data, baseUrl });
        if (n) results.push(n);
      } catch (err) {
        console.error(`[notification] failed for user ${userId}:`, err.message);
      }
    }
    return results;
  },

  // ============ USER-FACING ============
  async listForUser(userId, { unreadOnly, limit, offset }) {
    return notificationRepository.listForUser(userId, {
      unreadOnly: !!unreadOnly,
      limit: Number(limit) || 50,
      offset: Number(offset) || 0,
    });
  },

  async unreadCount(userId) {
    return notificationRepository.unreadCount(userId);
  },

  async markRead(id, userId) {
    const n = await notificationRepository.markRead(id, userId);
    if (!n) throw AppError.notFound("Notification not found");
    return n;
  },

  async markAllRead(userId) {
    return notificationRepository.markAllRead(userId);
  },

  async getPreferences(userId) {
    return notificationRepository.getPreferences(userId);
  },

  async updatePreference(
    userId,
    notificationType,
    { emailEnabled, inAppEnabled },
  ) {
    if (!TEMPLATES[notificationType]) {
      throw AppError.badRequest(
        `Unknown notification type: ${notificationType}`,
      );
    }
    return notificationRepository.upsertPreference({
      userId,
      notificationType,
      emailEnabled: emailEnabled ?? true,
      inAppEnabled: inAppEnabled ?? true,
    });
  },

  // ============ ADMIN BROADCAST ============
  async broadcast({ title, body, linkUrl, roleCode }, _adminId) {
    const { query } = await import("../config/db.js");
    const { rows } = await query(
      `SELECT DISTINCT u.id
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id
         JOIN roles r ON r.id = ur.role_id
        WHERE u.account_status = 'active'
          AND ($1::varchar IS NULL OR r.role_code = $1::varchar)`,
      [roleCode ?? null],
    );

    let created = 0;
    for (const row of rows) {
      try {
        await notificationRepository.create({
          userId: row.id,
          notificationType: "broadcast",
          title,
          body,
          linkUrl,
          metadata: {},
        });
        created++;
      } catch (err) {
        console.error("[broadcast] failed for user", row.id, err.message);
      }
    }
    return { recipientCount: created };
  },
};
