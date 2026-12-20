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

import type { GuestEntry } from "~/components/RsvpForm";
import { couple, mealOptions, rsvpDeadline, wedding } from "~/data/wedding";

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
  // In the website's own look, like the invitation email
  // (emails/invitation.html): a burgundy head with the names in script, as
  // the site's burgundy panels are; then the site's paper white with black
  // words, its small labels, its grey rules, an outlined button like the
  // site's, and a burgundy foot. Gmail ignores web fonts, so the script and
  // the head's capitals are pictures, served from the site's public/email/
  // folder; the rest uses the site's Nunito Sans, Cormorant Garamond and
  // Libre Baskerville (the real fonts in Apple Mail, close fallbacks
  // elsewhere).
  const burgundy = "#48111e";
  const ink = "#000000";
  const ivory = "#e0d5cd";
  const paper = "#faf8f4";
  const ground = "#eee7e7";
  const rule = "#d0cecc";
  const sans = "'Nunito Sans',Helvetica,Arial,sans-serif";
  const serif = "'Cormorant Garamond',Georgia,'Times New Roman',serif";
  const labelFace = "'Libre Baskerville',Georgia,'Times New Roman',serif";

  // The images load from the site the guest RSVP'd on.
  let origin = "";
  try {
    origin = new URL(rsvp.rsvpUrl).origin;
  } catch {
    // No usable site address: the images fall back to their alt text.
  }
  // Each takes a share of the space up to its own width, so a mail app that
  // blocks pictures can't widen the card; `words` sets the alt text it shows
  // in the picture's place (light on the burgundy bands, burgundy on the card).
  const img = (
    file: string,
    width: number,
    height: number,
    alt: string,
    margin: string,
    words: string,
  ) =>
    `<img src="${esc(origin)}/email/${file}" width="${width}" height="${height}" alt="${esc(alt)}" style="display:block;border:0;margin:${margin};width:100%;max-width:${width}px;height:auto;text-align:center;${words}">`;
  const onBand = ivory;
  const smallCaps = (color: string) =>
    `font-family:${serif};font-size:11px;line-height:15px;letter-spacing:2px;text-transform:uppercase;color:${color};`;
  const scriptWords = (color: string, size: number) =>
    `font-family:${serif};font-style:italic;font-size:${size}px;line-height:${Math.round(size * 1.4)}px;color:${color};`;

  // The site's small label: capitals in the body serif, spaced out.
  const label = `font-family:${labelFace};font-size:12px;line-height:1.5;letter-spacing:2.2px;text-transform:uppercase;color:${ink};`;
  // The site's running text.
  const words = `font-family:${sans};font-weight:300;font-size:17px;line-height:1.75;color:${ink};`;

  const guestRows = rsvp.guests
    .map((g, i) => {
      const dietary =
        g.attending === "yes" && g.dietary
          ? `<div style="font-family:${sans};font-weight:300;font-size:15px;line-height:1.6;color:${ink};padding-top:8px;">Dietary restrictions: ${escLines(g.dietary)}</div>`
          : "";
      const border = i > 0 ? `border-top:1px solid ${rule};` : "";
      return `<tr><td align="center" style="${border}padding:20px 0;">
<div style="font-family:${serif};font-weight:500;font-size:28px;line-height:1.2;color:${ink};">${esc(g.name)}</div>
<div style="${label}padding-top:8px;">${answer(g)}</div>${dietary}
</td></tr>`;
    })
    .join("");

  const extra = (title: string, value: string) =>
    value
      ? `<p style="${label}margin:32px 0 8px 0;">${title}</p><p style="margin:0;${words}">${escLines(value)}</p>`
      : "";

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Libre+Baskerville&family=Nunito+Sans:wght@300&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background-color:${ground};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${ground};">${esc(opening)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${ground};">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:${paper};">

<tr><td align="center" bgcolor="${burgundy}" style="background-color:${burgundy};padding:56px 24px 52px 24px;">
${img("caps-rsvp-received.png", 150, 16, "RSVP received", "0 auto 26px auto", smallCaps(onBand))}
${img("script-names-ivory.png", 360, 72, couple.combined, "0 auto", scriptWords(onBand, 30))}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px auto 0 auto;"><tr><td style="width:48px;height:1px;line-height:1px;font-size:1px;background-color:${ivory};">&nbsp;</td></tr></table>
${img("caps-date.png", 240, 20, wedding.dateLong, "24px auto 0 auto", smallCaps(onBand))}
</td></tr>

<tr><td align="center" style="padding:52px 36px 12px 36px;">
<p style="margin:0 0 36px 0;${words}">${esc(opening)}</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 12px auto;">
<tr><td align="center" style="border-top:1px solid ${rule};border-bottom:1px solid ${rule};padding:28px 8px;">
<p style="${label}margin:0 0 6px 0;">Your party</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${guestRows}</table>
</td></tr>
</table>
${extra("Song requests", rsvp.song)}
${extra("Your note to us", rsvp.note)}

<p style="margin:44px 0 24px 0;${words}">${esc(change.replace(/:$/, "."))}</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 52px auto;"><tr>
<td align="center" style="border:1px solid ${ink};border-radius:2px;">
<a href="${esc(rsvp.rsvpUrl)}" style="display:inline-block;padding:13px 30px;font-family:${labelFace};font-size:13px;line-height:1.5;letter-spacing:1px;text-transform:uppercase;color:${ink};text-decoration:none;">Update RSVP</a>
</td></tr></table>

<p style="margin:0 0 10px 0;${words}">With love,</p>
${img("script-names-ink.png", 240, 48, couple.combined, "0 auto 48px auto", scriptWords(ink, 26))}
</td></tr>

<tr><td align="center" bgcolor="${burgundy}" style="background-color:${burgundy};padding:26px 32px;">
<p style="margin:0;font-family:${labelFace};font-size:12px;line-height:1.8;letter-spacing:2.2px;color:${ivory};"><a href="${esc(origin || rsvp.rsvpUrl)}" style="color:${ivory};text-decoration:none;">${esc(origin ? origin.replace(/^https?:\/\//, "") : rsvp.rsvpUrl)}</a></p>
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
  const accepted = rsvp.guests.filter((g) => g.attending === "yes").map((g) => g.name);
  const declined = rsvp.guests.filter((g) => g.attending === "no").map((g) => g.name);
  const verb = (names: string[], one: string, many: string) =>
    `${nameList(names)} ${names.length === 1 ? one : many}`;

  const parts: string[] = [];
  if (accepted.length) parts.push(verb(accepted, "accepts", "accept"));
  if (declined.length) parts.push(verb(declined, "declines", "decline"));
  const subject = `RSVP: ${parts.join("; ")}`;

  // One line per person, then what the household wrote.
  const lines: string[] = [];
  for (const g of rsvp.guests) {
    const meal = mealOptions.find((m) => m.id === g.mealId)?.name;
    const details = [
      g.attending === "yes" ? "Accepts" : "Declines",
      ...(meal ? [meal] : []),
      ...(g.attending === "yes" && g.dietary ? [`Dietary: ${g.dietary}`] : []),
    ];
    lines.push(`${g.name}: ${details.join(". ")}`);
  }
  const extras: Array<[string, string]> = [];
  if (rsvp.song) extras.push(["Song requests", rsvp.song]);
  if (rsvp.note) extras.push(["Note", rsvp.note]);

  // The replies page, on the site the household answered on.
  let repliesUrl = "";
  try {
    repliesUrl = new URL("/replies", rsvp.rsvpUrl).href;
  } catch {
    // No usable site address: the notice goes without the link.
  }

  const text = [
    ...lines,
    ...extras.flatMap(([title, value]) => ["", `${title}:`, value]),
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
${extras
  .map(
    ([title, value]) =>
      `<p style="${p}margin-top:16px;"><strong>${esc(title)}</strong><br>${escLines(value)}</p>`,
  )
  .join("\n")}
<p style="${small}">Invitation email: ${esc(rsvp.to)}${
    repliesUrl ? `<br><a href="${esc(repliesUrl)}" style="color:#48111e;">All replies</a>` : ""
  }</p>
</body>
</html>`;

  return { subject, text, html };
}

/**
 * Tell the couple that a household has just replied (or changed their
 * reply): who accepts and who declines, with what they wrote. Sent from the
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
