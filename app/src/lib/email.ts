import "server-only";
import { Resend } from "resend";

/**
 * Thin email wrapper.
 *
 * When RESEND_API_KEY is set: sends via Resend from RESEND_FROM (default
 * "Geology.mn <no-reply@geology.mn>"). Until that domain is verified in
 * Resend's dashboard you can point RESEND_FROM at "onboarding@resend.dev"
 * and mail will still deliver.
 *
 * When RESEND_API_KEY is NOT set: logs to the server console (dev fallback).
 */

type SendInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

function defaultFrom(): string {
  return process.env.RESEND_FROM ?? "Geology.mn <onboarding@resend.dev>";
}

export async function sendEmail(input: SendInput): Promise<{ ok: boolean; message?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    // eslint-disable-next-line no-console
    console.log(
      `\n[email · dev fallback] ${input.to} · ${input.subject}\n` +
        `  from: ${defaultFrom()}\n` +
        `  body:\n${input.text.replace(/^/gm, "    ")}\n`,
    );
    return { ok: true };
  }

  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: defaultFrom(),
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    if (result.error) {
      return { ok: false, message: result.error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, message: (err as Error).message };
  }
}

/** Password-reset email template. EN only — auth emails don't need MN. */
export function passwordResetTemplate(resetUrl: string) {
  const text = [
    "Someone (hopefully you) requested a password reset for your Geology.mn account.",
    "",
    "Set a new password within the next hour by opening this link:",
    resetUrl,
    "",
    "If you didn't request this, you can safely ignore this email — your password won't change.",
    "",
    "— Geology.mn",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="font-family: Georgia, serif; color: #1a1410; max-width: 560px; margin: 0 auto; padding: 32px 24px;">
    <h1 style="font-style: italic; font-weight: 500; font-size: 28px; margin: 0 0 24px;">Geology<span style="color: #c9a876;">.mn</span></h1>
    <p style="font-size: 17px; line-height: 1.6;">Someone (hopefully you) requested a password reset for your Geology.mn account.</p>
    <p style="font-size: 17px; line-height: 1.6;">Set a new password within the next hour:</p>
    <p style="margin: 28px 0;">
      <a href="${resetUrl}" style="background: #1a1410; color: #f2ece0; padding: 12px 20px; text-decoration: none; font-family: 'Helvetica Neue', sans-serif; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; font-size: 12px;">Set new password</a>
    </p>
    <p style="font-size: 14px; color: #6a5f50; line-height: 1.6;">Or paste this URL into your browser:<br><a href="${resetUrl}" style="color: #9a7f52;">${resetUrl}</a></p>
    <p style="font-size: 14px; color: #6a5f50; line-height: 1.6;">If you didn't request this, you can safely ignore this email — your password won't change.</p>
    <hr style="border: 0; border-top: 1px solid rgba(26,20,16,0.12); margin: 32px 0;">
    <p style="font-family: 'Courier New', monospace; font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: #6a5f50;">Geology.mn</p>
  </body>
</html>`;

  return {
    subject: "Reset your Geology.mn password",
    text,
    html,
  };
}
