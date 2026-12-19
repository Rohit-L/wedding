import { useEffect, useState } from "react";
import {
  Form,
  redirect,
  useActionData,
  useNavigation,
  useSearchParams,
} from "react-router";

import type { Route } from "./+types/enter";
import { Monogram } from "~/components/Monogram";
import "~/components/motion.css";
import { couple } from "~/data/wedding";
import {
  clearGuestCookie,
  createGuestCookie,
  redirectIfSignedIn,
  safeRedirect,
} from "~/lib/auth.server";
import { findInvite, findInviteByKey } from "~/lib/rsvp-store.server";
import { OpeningPhoto } from "~/site/OpeningPhoto";

import "~/site/site.css";

type ActionData = { error: string; email: string } | undefined;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** The dark of the trees at the photograph's top edge (`.n3-gate` in site.css). */
const GATE_BACKDROP = "#141a13";

export function meta() {
  return [
    { title: `${couple.combined} · Private Celebration` },
    // Older iOS Safari colours its bars from this; newer ones use the page
    // background, which `.n3-gate` darkens.
    { name: "theme-color", content: GATE_BACKDROP },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  // A household's own link from their invitation email (`?k=…`, see
  // lib/invite-link.server.ts): it signs them in with no typing, whoever was
  // signed in on this browser before. The #section the link ends in never
  // reaches the server; the browser carries it over the redirect by itself.
  // A link that isn't recognised (or a sheet that can't be read) just shows
  // the form below.
  const key = new URL(request.url).searchParams.get("k");
  if (key) {
    const invite = await findInviteByKey(key);
    if (invite.status === "found") {
      throw redirect("/", {
        headers: {
          "Set-Cookie": await createGuestCookie(invite.email),
        },
      });
    }
  }

  await redirectIfSignedIn(request);
  return null;
}

/**
 * The door: a guest enters the email their invitation was sent to. If it is on
 * the Invites tab they are signed in with it — the same email then opens their
 * RSVP.
 */
export async function action({ request }: Route.ActionArgs): Promise<ActionData | Response> {
  const form = await request.formData();

  // "Use a different email" (from the RSVP form): sign out and start again.
  if (form.get("intent") === "switch") {
    return redirect("/enter", {
      headers: { "Set-Cookie": await clearGuestCookie(request) },
    });
  }

  const email = String(form.get("email") ?? "").trim();
  if (!EMAIL_RE.test(email)) {
    return {
      error: "That email doesn't look quite right — please try again.",
      email,
    };
  }

  const invite = await findInvite(email);
  if (invite.status === "not-found") {
    return {
      error:
        "We couldn't find an invitation for that email. Please use the address your invitation was sent to, or reach out to us.",
      email,
    };
  }
  if (invite.status === "error") {
    return {
      error:
        "Sorry — we couldn't check that just now. Please try again in a moment.",
      email,
    };
  }

  // Send the guest back to wherever they were headed before the gate,
  // validated to same-site paths. A link to a section (the /#rsvp link in the
  // RSVP confirmation email) keeps its #section: the browser never sends that
  // part to the server, so the form posts it alongside (see `hash` below).
  const target = safeRedirect(form.get("redirectTo"));
  const hash = String(form.get("hash") ?? "");
  const section =
    /^#[\w-]{1,40}$/.test(hash) && !target.includes("#") ? hash : "";
  return redirect(target + section, {
    headers: {
      "Set-Cookie": await createGuestCookie(invite.email),
    },
  });
}

export default function Enter() {
  const actionData = useActionData() as ActionData;
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "";
  // Being redirected here from /#rsvp leaves the #rsvp on this page's address
  // (browsers carry it across the redirect). Only the browser can see it, so
  // read it once the page is up and send it with the form.
  const [hash, setHash] = useState("");
  useEffect(() => setHash(window.location.hash), []);
  // A recognised email redirects away from /enter: while that loads, the form
  // fades out over the photo (the home page opens on the same photo).
  const navigation = useNavigation();
  const unlocking =
    navigation.state !== "idle" &&
    navigation.location !== undefined &&
    navigation.location.pathname !== "/enter";
  // The button keeps its "One moment…" while it fades with the form, so its
  // words don't change back on the way out.
  const checking = navigation.state === "submitting" || unlocking;

  return (
    // The home page's opening, with the form where the names will be: the
    // same photograph in the same place (site.css, `.n3-open`), so signing
    // in leaves the photograph where it is and only the words change.
    <main className="n3">
      <section className="n3-open n3-gate">
        <OpeningPhoto />
        <div className="n3-open-words">
          <Form
            method="post"
            // The home page arrives as a cross-fade from this one, where the
            // browser can do that (see "Signing in" in motion.css): the form
            // dissolves as the names are written in.
            viewTransition
            // A phone's keyboard pushes this page up the screen. Putting it
            // away as the email is sent lets the page settle back while the
            // email is checked, so the photo is where the home page has it
            // when the two cross-fade. (After a mistyped email the guest taps
            // the field again to bring the keyboard back.)
            onSubmit={() => {
              if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
              }
            }}
            className={`n3-gate-form ${unlocking ? "is-leaving" : ""}`}
          >
            {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
            {hash && <input type="hidden" name="hash" value={hash} />}
            {/* The couple's monogram, written in by the pen (Monogram.tsx). */}
            <div className="n3-gate-mark">
              <Monogram id="gate-monogram" className="text-[1.5rem]" />
            </div>
            <p className="n3-label">Let&rsquo;s find your invitation</p>
            {/* Its text stays at least 16px, so iOS Safari doesn't zoom in
                when it is tapped. */}
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              autoFocus
              placeholder="Email address"
              aria-label="Email address"
              defaultValue={actionData?.email}
              className="n3-gate-field"
              aria-invalid={actionData?.error ? true : undefined}
              aria-describedby={actionData?.error ? "email-error" : undefined}
            />
            {actionData?.error && (
              <p id="email-error" role="alert" className="n3-gate-error">
                {actionData.error}
              </p>
            )}
            <button type="submit" disabled={checking} className="n3-gate-button n3-label">
              {checking ? "One moment…" : "Enter"}
            </button>
          </Form>
        </div>
      </section>
    </main>
  );
}
