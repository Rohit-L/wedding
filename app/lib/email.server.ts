/**
 * Server-only: the confirmation email a household gets after they RSVP.
 *
 * It is sent from the couple's own Gmail account over Gmail's SMTP server,
 * signed in with an app password (GMAIL_USER / GMAIL_APP_PASSWORD — see
 * .env.example and the README). Each message lands in that account's Sent
 * folder and replies come back to its inbox.
 *
 * The email is a courtesy on top of the RSVP: it is only sent once the
 * response is safely in the sheet, and nothing here ever throws — a missing
 * config or a failed send is logged and the guest still sees their
 * confirmation.
 */
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

import type { GuestEntry } from "~/components/RsvpForm";
import { couple, rsvpDeadline, wedding } from "~/data/wedding";

/** How long to wait on Gmail before giving up, so a slow send can't hold up the guest. */
const SEND_TIMEOUT_MS = 8000;

export type RsvpEmail = {
  /** The invitation's email — the address the guest signed in with. */
  to: string;
  guests: GuestEntry[];
  note: string;
  song: string;
  /** Where the guest can change their response, e.g. https://example.com/#rsvp */
  rsvpUrl: string;
};

export type SendResult = "sent" | "skipped" | "failed";

function readConfig() {
  const user = process.env.GMAIL_USER?.trim();
  // Google shows app passwords in four space-separated groups; the spaces
  // aren't part of it, so a value pasted either way works.
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return null;
  return { user, pass };
}

// One connection setup per server instance, re-made if the account changes.
let cached: { key: string; transport: Transporter } | null = null;
function getTransport(config: { user: string; pass: string }) {
  const key = `${config.user}:${config.pass}`;
  if (cached?.key !== key) {
    cached = {
      key,
      transport: nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: { user: config.user, pass: config.pass },
        connectionTimeout: SEND_TIMEOUT_MS,
        greetingTimeout: SEND_TIMEOUT_MS,
        socketTimeout: SEND_TIMEOUT_MS,
      }),
    };
  }
  return cached.transport;
}

let warnedUnconfigured = false;

/** Email the household a summary of the RSVP that was just saved. */
export async function sendRsvpConfirmation(rsvp: RsvpEmail): Promise<SendResult> {
  const config = readConfig();
  if (!config) {
    if (!warnedUnconfigured) {
      warnedUnconfigured = true;
      console.warn(
        "[Email] GMAIL_USER / GMAIL_APP_PASSWORD are not set — RSVP confirmation emails are off.",
      );
    }
    return "skipped";
  }

  const message = buildRsvpEmail(rsvp);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const send = getTransport(config).sendMail({
      from: { name: couple.combined, address: config.user },
      to: rsvp.to,
      replyTo: config.user,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    // A send that lands after we stop waiting is fine; just don't let its
    // eventual failure become an unhandled rejection.
    send.catch(() => {});
    await Promise.race([
      send,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`timed out after ${SEND_TIMEOUT_MS}ms`)),
          SEND_TIMEOUT_MS,
        );
      }),
    ]);
    return "sent";
  } catch (error) {
    console.error("[Email] Failed to send the RSVP confirmation:", error);
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}

// ── the message ──────────────────────────────────────────────────────────

const esc = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Guest text can span lines (the note); keep them in the HTML version. */
const escLines = (value: string) => esc(value).replace(/\r?\n/g, "<br>");

/** Exported for tests and previews: the subject and both bodies, nothing sent. */
export function buildRsvpEmail(rsvp: RsvpEmail) {
  const accepted = rsvp.guests.filter((g) => g.attending === "yes");
  const allDeclined = accepted.length === 0;

  const subject = `Your RSVP for ${couple.combined}'s wedding`;
  const opening = allDeclined
    ? "Thank you for letting us know. We'll miss you."
    : `Thank you for your RSVP! We can't wait to celebrate with you in ${wedding.city} on ${wedding.dateLong}.`;
  const change = `Need to make a change? You can update your RSVP any time before ${rsvpDeadline}:`;
  const signOff = `With love,\n${couple.combined}`;

  const answer = (g: GuestEntry) =>
    g.attending === "yes" ? "Joyfully accepts" : "Regretfully declines";

  // ── plain text ──
  const lines: string[] = [opening, "", "Here's what we have for your party:", ""];
  for (const g of rsvp.guests) {
    lines.push(`  ${g.name}: ${answer(g)}`);
    if (g.attending === "yes" && g.dietary) {
      lines.push(`    Dietary restrictions: ${g.dietary}`);
    }
  }
  if (rsvp.song) lines.push("", `Song requests: ${rsvp.song}`);
  if (rsvp.note) lines.push("", "Your note to us:", rsvp.note);
  lines.push("", change, rsvp.rsvpUrl, "", signOff);
  const text = lines.join("\n");

  // ── HTML ── (inline styles only: mail clients drop <style> blocks)
  const burgundy = "#48111e";
  const muted = "#6b6460";
  const rule = "#e0d5cd";
  const serif = "Georgia, 'Times New Roman', serif";
  const label = `font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${muted};`;

  const guestRows = rsvp.guests
    .map((g) => {
      const dietary =
        g.attending === "yes" && g.dietary
          ? `<div style="font-size:14px;color:${muted};padding-top:4px;">Dietary restrictions: ${escLines(g.dietary)}</div>`
          : "";
      return `<tr><td style="padding:12px 0;border-bottom:1px solid ${rule};">
<div style="font-size:17px;color:#1a1a1a;">${esc(g.name)}</div>
<div style="${label}padding-top:4px;color:${g.attending === "yes" ? burgundy : muted};">${answer(g)}</div>${dietary}
</td></tr>`;
    })
    .join("");

  const extra = (title: string, value: string) =>
    value
      ? `<p style="${label}margin:24px 0 6px;">${title}</p><p style="margin:0;font-size:15px;line-height:1.6;color:#1a1a1a;">${escLines(value)}</p>`
      : "";

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#faf8f4;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf8f4;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;font-family:${serif};color:#1a1a1a;">
<tr><td style="text-align:center;padding-bottom:24px;">
<div style="${label}color:${burgundy};">RSVP received</div>
<div style="font-size:28px;letter-spacing:0.06em;padding-top:10px;">${esc(couple.combined)}</div>
<div style="font-size:13px;color:${muted};padding-top:6px;">${esc(wedding.dateLong)} &middot; ${esc(wedding.city)}</div>
</td></tr>
<tr><td style="font-size:16px;line-height:1.6;padding-bottom:8px;">${esc(opening)}</td></tr>
<tr><td>
<p style="${label}margin:20px 0 0;">Your party</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${guestRows}</table>
${extra("Song requests", rsvp.song)}
${extra("Your note to us", rsvp.note)}
</td></tr>
<tr><td style="padding-top:28px;font-size:15px;line-height:1.6;">
${esc(change)}<br>
<a href="${esc(rsvp.rsvpUrl)}" style="color:${burgundy};">${esc(rsvp.rsvpUrl)}</a>
</td></tr>
<tr><td style="padding-top:28px;font-size:16px;line-height:1.6;">With love,<br>${esc(couple.combined)}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}
