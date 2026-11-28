import { env } from "./env.js";

let provider = null;

/**
 * Lazy-load the email provider based on env vars.
 * Priority: Resend > SMTP > console (dev).
 */
async function getProvider() {
  if (provider) return provider;

  // 1. Resend (recommended)
  if (env.RESEND_API_KEY) {
    const { Resend } = await import("resend");
    const client = new Resend(env.RESEND_API_KEY);
    provider = {
      name: "resend",
      async send({ to, subject, html, text }) {
        const result = await client.emails.send({
          from: env.EMAIL_FROM ?? "EBMS <noreply@ebms.dev>",
          to,
          subject,
          html,
          text,
        });
        return { id: result?.data?.id ?? null, status: "sent" };
      },
    };
    return provider;
  }

  // 2. SMTP (Postmark, SendGrid, Mailgun, etc.)
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.default.createTransport({
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT ?? 587),
      secure: Number(env.SMTP_PORT) === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
    provider = {
      name: "smtp",
      async send({ to, subject, html, text }) {
        const info = await transport.sendMail({
          from: env.EMAIL_FROM ?? "EBMS <noreply@ebms.dev>",
          to,
          subject,
          html,
          text,
        });
        return { id: info.messageId, status: "sent" };
      },
    };
    return provider;
  }

  // 3. Console (dev fallback — no actual sending)
  provider = {
    name: "console",
    async send({ to, subject, html, text }) {
      console.log("\n┌─── EMAIL (dev mode) ──────────────────────────────");
      console.log("│ To:", to);
      console.log("│ Subject:", subject);
      console.log(
        "│ Body:",
        text || html?.replace(/<[^>]+>/g, "").slice(0, 300),
      );
      console.log("└───────────────────────────────────────────────────\n");
      return { id: null, status: "sent" };
    },
  };
  return provider;
}

export async function sendEmail({ to, subject, html, text }) {
  const p = await getProvider();
  return p.send({ to, subject, html, text });
}

export async function getProviderName() {
  return (await getProvider()).name;
}
