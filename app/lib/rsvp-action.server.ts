/**
 * Server-only: the RSVP form's handler. The form lives in the RSVP section of
 * the home page and posts here through that route's `action` (see
 * routes/home.tsx), with an `intent` of `lookup` or `submit`.
 */
import { data } from "react-router";

import type { GuestEntry, RsvpActionData } from "~/components/RsvpForm";
import { mealOptions } from "~/data/wedding";
import { requireCheckedGuest } from "~/lib/auth.server";
import { sendRsvpConfirmation, sendRsvpNotice } from "~/lib/email.server";
import { inviteLinkSecret, invitePath } from "~/lib/invite-link.server";
import { lookupInvite, saveInviteRsvp } from "~/lib/rsvp-store.server";

/** Sanity cap on submitted party size — real invites are far smaller. */
const MAX_GUESTS = 20;

/**
 * The RSVP always belongs to the signed-in guest: the invitation is found by
 * the email they entered at the door (in their session), never one posted
 * with the form — so nobody can open or answer another household's RSVP.
 */
export async function handleRsvpAction(request: Request) {
  // This waits on the sheet, which the page itself no longer does: someone
  // taken off the list is signed out here, and a changed registry setting
  // goes back in the cookie for the page to pick up.
  const { guest, setCookie } = await requireCheckedGuest(request);
  return data(
    await answerRsvp(request, guest.email),
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

async function answerRsvp(
  request: Request,
  email: string,
): Promise<RsvpActionData> {
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "lookup") return handleLookup(email);
  if (intent === "submit") {
    // The link in the confirmation email: the household's own link to the
    // RSVP section of this same site, which opens without signing in again
    // (invite-link.server.ts). Behind the host's proxy the request can read
    // as plain http, so force https everywhere but local dev.
    const secret = inviteLinkSecret();
    const rsvpUrl = new URL(
      secret ? `${invitePath(email, secret)}#rsvp` : "/#rsvp",
      request.url,
    );
    if (!["localhost", "127.0.0.1", "[::1]"].includes(rsvpUrl.hostname)) {
      rsvpUrl.protocol = "https:";
    }
    return handleSubmit(form, email, rsvpUrl.href);
  }
  return { step: "error", error: "Something went wrong — please try again." };
}

/** Step 1 — open the signed-in guest's invitation. */
async function handleLookup(email: string): Promise<RsvpActionData> {
  const result = await lookupInvite(email);
  if (result.status === "not-found") {
    return {
      step: "error",
      error:
        "We couldn't find your invitation just now. Please try again, or reach out to us directly.",
    };
  }
  if (result.status === "error") {
    return {
      step: "error",
      error:
        "Sorry — we couldn't open your RSVP just now. Please try again in a moment.",
    };
  }

  return {
    step: "form",
    guests: result.guests,
    note: result.note,
    song: result.song,
  };
}

/**
 * Step 2 — validate the per-guest responses, write them to the sheet, then
 * email the household a confirmation.
 * The names posted here are only used to line responses up with the people on
 * the Invites tab; the store rejects any that aren't on the invitation.
 */
async function handleSubmit(
  form: FormData,
  email: string,
  rsvpUrl: string,
): Promise<RsvpActionData> {
  const guestCount = Number.parseInt(String(form.get("guestCount") ?? ""), 10);
  if (
    !Number.isFinite(guestCount) ||
    guestCount < 1 ||
    guestCount > MAX_GUESTS
  ) {
    return {
      step: "error",
      error: "Something went wrong — please try again.",
    };
  }

  const guests: GuestEntry[] = [];
  const errors: Record<string, string> = {};
  for (let i = 0; i < guestCount; i++) {
    const name = String(form.get(`guest-${i}-name`) ?? "").trim().slice(0, 120);
    const attendingRaw = String(form.get(`guest-${i}-attending`) ?? "");
    const mealId = String(form.get(`guest-${i}-meal`) ?? "");
    const dietary = String(form.get(`guest-${i}-dietary`) ?? "")
      .trim()
      .slice(0, 300);

    if (!name) {
      // Names come from our own hidden fields — a blank one means tampering
      // or a stale form. Have the guest reopen their invitation.
      return {
        step: "error",
        error: "Something went wrong — please try again.",
      };
    }

    const attending =
      attendingRaw === "yes" || attendingRaw === "no" ? attendingRaw : "";
    if (attending === "") {
      errors[`g${i}-attending`] = `Please choose an option for ${name}.`;
    }
    const validMeal = mealOptions.some((m) => m.id === mealId);

    guests.push({
      name,
      attending,
      mealId: attending === "yes" && validMeal ? mealId : "",
      dietary: attending === "yes" ? dietary : "",
    });
  }

  const note = String(form.get("note") ?? "").trim().slice(0, 1000);
  // Song requests are for a party with someone coming: when every guest has
  // declined, the form hides the field and whatever it still holds is dropped.
  const everyoneDeclined =
    guests.length > 0 && guests.every((guest) => guest.attending === "no");
  const song = everyoneDeclined
    ? ""
    : String(form.get("song") ?? "").trim().slice(0, 200);

  if (Object.keys(errors).length > 0) {
    return { step: "form", guests, note, song, errors };
  }

  const result = await saveInviteRsvp(email, guests, { note, song });
  if (result.status === "not-found" || result.status === "mismatch") {
    return {
      step: "error",
      error:
        "Your invitation looks different than expected — please try again.",
    };
  }
  if (result.status === "error") {
    return {
      step: "form",
      guests,
      note,
      song,
      formError:
        "Sorry — we couldn't save your RSVP just now. Please try again in a moment.",
    };
  }

  // Saved — now email the household a copy, and the couple a short notice
  // that they replied. Awaited so the sends finish before the serverless
  // function is frozen, and sent together so the guest waits no longer for
  // two than for one. Neither ever fails the RSVP: both log and swallow
  // their own errors.
  const rsvp = { to: email, guests, note, song, rsvpUrl };
  await Promise.all([sendRsvpConfirmation(rsvp), sendRsvpNotice(rsvp)]);

  return {
    step: "done",
    accepted: guests.filter((g) => g.attending === "yes").map((g) => g.name),
    declined: guests.filter((g) => g.attending === "no").map((g) => g.name),
  };
}
