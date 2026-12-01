import nodemailer from "nodemailer";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Sends the password reset email through SMTP (SMTP_URL, e.g. smtp://user:pass@smtp.example.com:587).
 * Without SMTP_URL the link is printed to the server console, which is enough for local development.
 */
export async function sendPasswordReset(to: string, name: string | null, link: string): Promise<void> {
  const url = process.env.SMTP_URL;
  if (!url) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_URL is not set; cannot send email.");
    console.log(`\n[dev] Password reset link for ${to}:\n${link}\n`);
    return;
  }
  const hello = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  await nodemailer.createTransport(url).sendMail({
    from: process.env.EMAIL_FROM ?? "Pathfinder <no-reply@localhost>",
    to,
    subject: "Reset your Pathfinder password",
    text: `${hello}\n\nUse this link to choose a new password. It works once and expires in 1 hour:\n${link}\n\nIf you didn't ask for this, you can ignore this email.`,
    html: `<p>${escapeHtml(hello)}</p><p>Use the button below to choose a new password. It works once and expires in 1 hour.</p><p><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#4f46e5;color:#fff;text-decoration:none;font-weight:600">Choose a new password</a></p><p style="color:#666;font-size:13px">If you didn't ask for this, you can ignore this email.</p>`,
  });
}

export async function sendVerificationEmail(to: string, name: string | null, link: string): Promise<void> {
  const url = process.env.SMTP_URL;
  if (!url) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_URL is not set; cannot send email.");
    console.log(`\n[dev] Email verification link for ${to}:\n${link}\n`);
    return;
  }
  const hello = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  await nodemailer.createTransport(url).sendMail({
    from: process.env.EMAIL_FROM ?? "Pathfinder <no-reply@localhost>",
    to,
    subject: "Verify your Pathfinder email",
    text: `${hello}\n\nConfirm your email address by opening this link (expires in 24 hours):\n${link}\n\nIf you didn't create a Pathfinder account, you can ignore this email.`,
    html: `<p>${escapeHtml(hello)}</p><p>Confirm your email address by clicking the button below. This link expires in 24 hours.</p><p><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#4f46e5;color:#fff;text-decoration:none;font-weight:600">Verify email</a></p><p style="color:#666;font-size:13px">If you didn't create a Pathfinder account, you can ignore this email.</p>`,
  });
}
