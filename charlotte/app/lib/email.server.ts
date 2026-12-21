/**
 * Server-only: the confirmation email a household gets after they RSVP, and
 * the short notice the couple gets saying that they did (sendRsvpNotice, at
 * the end of this file).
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

import { comesToAny, type GuestEntry } from "~/lib/rsvp-answers";
import { couple, events, rsvpDeadline, wedding } from "~/data/wedding";

/** How long to wait on Gmail before giving up, so a slow send can't hold up the guest. */
const SEND_TIMEOUT_MS = 8000;

export type RsvpEmail = {
  /** The invitation's email — the address the guest signed in with. */
  to: string;
  guests: GuestEntry[];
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
  return sendWithin(
    config,
    {
      from: { name: couple.combined, address: config.user },
      to: rsvp.to,
      replyTo: config.user,
      subject: message.subject,
      text: message.text,
      html: message.html,
    },
    "the RSVP confirmation",
  );
}

/** Send one message, waiting at most SEND_TIMEOUT_MS. Never throws. */
async function sendWithin(
  config: { user: string; pass: string },
  mail: Parameters<Transporter["sendMail"]>[0],
  what: string,
): Promise<SendResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const send = getTransport(config).sendMail(mail);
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
    console.error(`[Email] Failed to send ${what}:`, error);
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

/** Exported for tests and previews: the subject and both bodies, nothing sent. */
export function buildRsvpEmail(rsvp: RsvpEmail) {
  const allDeclined = !rsvp.guests.some(comesToAny);

  const subject = `Your RSVP for ${couple.combined}'s wedding celebrations`;
  const opening = allDeclined
    ? "Thank you for letting us know. You will be missed."
    : `Thank you for your reply. We look forward to celebrating with you in ${wedding.city} on ${wedding.dateLong}.`;
  const change = rsvpDeadline
    ? `Should your plans change, you may update your reply at any time before ${rsvpDeadline}:`
    : "Should your plans change, you may update your reply at any time:";
  const signOff = `With love,\n${couple.combined}`;

  /** Each evening with this guest's answer to it. */
  const answers = (g: GuestEntry) =>
    events.map((event) => ({
      evening: `${event.day}, ${event.name}`,
      answer: g.attending[event.id] === "yes" ? "Joyfully accepts" : "Regretfully declines",
    }));

  // ── plain text ──
  const lines: string[] = [opening, "", "Here is what we have for your party:"];
  for (const g of rsvp.guests) {
    lines.push("", `  ${g.name}`);
    for (const { evening, answer } of answers(g)) lines.push(`    ${evening}: ${answer}`);
  }
  lines.push("", change, rsvp.rsvpUrl, "", signOff);
  const text = lines.join("\n");

  // ── HTML ── (inline styles only: mail clients drop <style> blocks)
  // In the website's own look, like the invitation email
  // (emails/invitation.html): a deep green header with the names in the
  // site's script, the paper white page with deep green lettering and small
  // spaced labels, and a sage foot. Gmail ignores web fonts, so the script is
  // in two images, served from the site's public/email/ folder. Each is the
  // full width of the card with its own ground drawn in: an app that changes
  // an email's colours for a dark screen (Gmail on an iPhone) leaves pictures
  // alone, so no block of another colour shows round the names. The rest uses
  // the Nunito Sans / Cormorant Garamond stacks (the real fonts in Apple Mail,
  // Helvetica and Georgia elsewhere).
  const paper = "#f6f1e6";
  const ground = "#dde3d4"; // around the card on a wide screen: a pale sage
  const green = "#14342a";
  const sage = "#c9d2bd";
  const ink = "#16291f";
  const muted = "#505d53"; // the ink as the site's labels have it, a little let back
  const rule = "#d2d1c6";
  const sans = "'Nunito Sans',Helvetica,Arial,sans-serif";
  const serif = "'Cormorant Garamond',Georgia,'Times New Roman',serif";

  // The images load from the site the guest RSVP'd on.
  let origin = "";
  try {
    origin = new URL(rsvp.rsvpUrl).origin;
  } catch {
    // No usable site address: the images fall back to their alt text.
  }
  // A picture the full width of the card, with its own ground drawn in.
  const band = (file: string, height: number, color: string) =>
    `<img src="${esc(origin)}/email/${file}" width="600" height="${height}" alt="${esc(couple.combined)}" style="display:block;border:0;width:100%;max-width:600px;height:auto;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:24px;line-height:60px;color:${color};text-align:center;">`;

  const label = `font-family:${sans};font-weight:600;font-size:11px;line-height:1.8;letter-spacing:2.6px;text-transform:uppercase;color:${muted};`;

  const guestRows = rsvp.guests
    .map((g, i) => {
      const evenings = answers(g)
        .map(
          ({ evening, answer }) =>
            `<div style="font-family:${sans};font-weight:300;font-size:15px;line-height:1.6;color:${ink};padding-top:12px;">${esc(evening)}</div>
<div style="${label}padding-top:2px;">${answer}</div>`,
        )
        .join("\n");
      const border = i > 0 ? `border-top:1px solid ${rule};` : "";
      return `<tr><td align="center" style="${border}padding:20px 0;">
<div style="font-family:${serif};font-style:italic;font-weight:500;font-size:24px;line-height:1.3;color:${green};">${esc(g.name)}</div>
${evenings}
</td></tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Nunito+Sans:wght@300;600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background-color:${ground};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${ground};">${esc(opening)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${ground};">
<tr><td align="center" style="padding:32px 0 32px 0;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:${paper};">

<tr><td bgcolor="${green}" style="padding:0;font-size:0;line-height:0;background-color:${green};">
${band("couple-band.png", 170, "#ffffff")}
</td></tr>

<tr><td align="center" style="padding:46px 28px 0 28px;">
<p style="${label}margin:0 0 20px 0;">RSVP received</p>
<p style="margin:0 0 36px 0;font-family:${sans};font-weight:300;font-size:16px;line-height:1.8;color:${ink};">${esc(opening)}</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 12px auto;">
<tr><td align="center" style="border-top:1px solid ${rule};border-bottom:1px solid ${rule};padding:28px 0 10px 0;">
<p style="${label}margin:0;">Your party</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${guestRows}</table>
</td></tr>
</table>

<p style="margin:38px 0 24px 0;font-family:${sans};font-weight:300;font-size:15px;line-height:1.8;color:${ink};">${esc(change.replace(/:$/, "."))}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 46px auto;"><tr>
<td align="center" bgcolor="${green}" style="background-color:${green};border-radius:2px;">
<a href="${esc(rsvp.rsvpUrl)}" style="display:inline-block;padding:16px 44px;font-family:${sans};font-weight:600;font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#ffffff;text-decoration:none;">Update RSVP</a>
</td></tr></table>

<p style="margin:0 0 4px 0;font-family:${sans};font-weight:300;font-size:15px;line-height:1.7;color:${ink};">With love,</p>
</td></tr>

<tr><td style="padding:0;font-size:0;line-height:0;">
${band("sign-off.png", 96, green)}
</td></tr>

<tr><td align="center" bgcolor="${sage}" style="background-color:${sage};padding:24px 20px;">
<p style="${label}color:#455548;margin:0;">${esc(wedding.dateLong)}</p>
<p style="${label}color:#455548;margin:2px 0 10px 0;">${esc(wedding.city)}</p>
<p style="${label}color:#455548;margin:0;"><a href="${esc(origin || rsvp.rsvpUrl)}" style="color:#455548;text-decoration:none;">${esc(origin ? origin.replace(/^https?:\/\//, "") : rsvp.rsvpUrl)}</a></p>
</td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject, text, html };
}

// ── the notice to the couple ─────────────────────────────────────────────

/**
 * Who is told when a household replies. By default it is the Gmail account
 * the site sends from, so the notice arrives in that account's own inbox.
 * RSVP_NOTIFY_TO changes that: one address, or several separated by commas,
 * or "off" for no notices at all.
 */
function noticeRecipients(user: string): string[] {
  const setting = process.env.RSVP_NOTIFY_TO?.trim();
  if (!setting) return [user];
  if (setting.toLowerCase() === "off") return [];
  return setting
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
}

/** "Priya Sharma", "Priya Sharma and Sam Patel", "A, B and C". */
function nameList(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** Exported for tests and previews: the subject and both bodies, nothing sent. */
export function buildRsvpNotice(rsvp: RsvpEmail) {
  // Which evenings each person is coming to: "Friday and Saturday", or
  // "declines" for neither.
  const coming = (g: GuestEntry) => {
    const days = events.filter((event) => g.attending[event.id] === "yes").map((e) => e.day);
    return days.length ? nameList(days) : "declines";
  };
  const subject = `RSVP: ${rsvp.guests.map((g) => `${g.name} (${coming(g)})`).join("; ")}`;

  // One line per person.
  const lines = rsvp.guests.map((g) => `${g.name}: ${coming(g)}`);

  // The replies page, on the site the household answered on.
  let repliesUrl = "";
  try {
    repliesUrl = new URL("/replies", rsvp.rsvpUrl).href;
  } catch {
    // No usable site address: the notice goes without the link.
  }

  const text = [
    ...lines,
    "",
    `Invitation email: ${rsvp.to}`,
    ...(repliesUrl ? [`All replies: ${repliesUrl}`] : []),
  ].join("\n");

  const p = "margin:0 0 6px 0;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#33312b;";
  const small = "margin:18px 0 0 0;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#7a6a63;";
  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:20px;background-color:#ffffff;">
${lines.map((line) => `<p style="${p}">${esc(line)}</p>`).join("\n")}
<p style="${small}">Invitation email: ${esc(rsvp.to)}${
    repliesUrl ? `<br><a href="${esc(repliesUrl)}" style="color:#14342a;">All replies</a>` : ""
  }</p>
</body>
</html>`;

  return { subject, text, html };
}

/**
 * Tell the couple that a household has just replied (or changed their
 * reply): which evenings each person is coming to. Sent from the
 * same Gmail account as the confirmation; replying to it writes to the
 * household. Like the confirmation it never throws and never holds up the
 * guest for long, and it is skipped where email isn't set up.
 */
export async function sendRsvpNotice(rsvp: RsvpEmail): Promise<SendResult> {
  const config = readConfig();
  if (!config) return "skipped";
  const to = noticeRecipients(config.user);
  if (to.length === 0) return "skipped";

  const message = buildRsvpNotice(rsvp);
  return sendWithin(
    config,
    {
      from: { name: `${couple.combined} · RSVP`, address: config.user },
      to,
      replyTo: rsvp.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    },
    "the notice of an RSVP",
  );
}
