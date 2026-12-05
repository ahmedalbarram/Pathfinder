import nodemailer from "nodemailer";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function sendEmail(to: string, subject: string, text: string, html: string, devLabel: string, link: string): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "Pathfinder <no-reply@localhost>";
  const smtpUrl = process.env.SMTP_URL?.trim();
  if (smtpUrl) {
    await nodemailer.createTransport(smtpUrl).sendMail({ from, to, subject, text, html });
    return;
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Resend API error (${res.status}): ${detail}`);
    }
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Neither SMTP_URL nor RESEND_API_KEY is set; cannot send email.");
  }
  console.log(`\n[dev] ${devLabel} for ${to}:\n${link}\n`);
}

/**
 * Sends the password reset email through SMTP (SMTP_URL) or Resend (RESEND_API_KEY).
 * Without either in development, the link is printed to the server console.
 */
export async function sendPasswordReset(to: string, name: string | null, link: string): Promise<void> {
  const hello = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  const text = `${hello}\n\nUse this link to choose a new password. It works once and expires in 1 hour:\n${link}\n\nIf you didn't ask for this, you can ignore this email.`;
  const html = `<p>${escapeHtml(hello)}</p><p>Use the button below to choose a new password. It works once and expires in 1 hour.</p><p><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#4f46e5;color:#fff;text-decoration:none;font-weight:600">Choose a new password</a></p><p style="color:#666;font-size:13px">If you didn't ask for this, you can ignore this email.</p>`;
  await sendEmail(to, "Reset your Pathfinder password", text, html, "Password reset link", link);
}

export async function sendVerificationEmail(to: string, name: string | null, link: string): Promise<void> {
  const hello = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  const text = `${hello}\n\nConfirm your email address by opening this link (expires in 24 hours):\n${link}\n\nIf you didn't create a Pathfinder account, you can ignore this email.`;
  const html = `<p>${escapeHtml(hello)}</p><p>Confirm your email address by clicking the button below. This link expires in 24 hours.</p><p><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#4f46e5;color:#fff;text-decoration:none;font-weight:600">Verify email</a></p><p style="color:#666;font-size:13px">If you didn't create a Pathfinder account, you can ignore this email.</p>`;
  await sendEmail(to, "Verify your Pathfinder email", text, html, "Email verification link", link);
}
