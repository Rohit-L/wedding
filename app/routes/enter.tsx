import { useEffect, useRef, useState } from "react";
import {
  Form,
  redirect,
  useActionData,
  useNavigation,
  useSearchParams,
} from "react-router";

import type { Route } from "./+types/enter";
import { IosLift } from "~/components/IosLift";
import { couple, lockScreenImage } from "~/data/wedding";
import {
  clearGuestCookie,
  createGuestCookie,
  redirectIfSignedIn,
  safeRedirect,
} from "~/lib/auth.server";
import { findInvite } from "~/lib/rsvp-store.server";

type ActionData = { error: string; email: string } | undefined;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** The dark the photo fades to at its bottom edge; see `.gate-page` in app.css. */
const GATE_BACKDROP = "#12110f";

export function meta() {
  return [
    { title: `${couple.combined} · Private Celebration` },
    // Older iOS Safari colours its bars from this; newer ones use the page
    // background, which `.gate-page` darkens.
    { name: "theme-color", content: GATE_BACKDROP },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  await redirectIfSignedIn(request);
  return null;
}

/**
 * The door: a guest enters the email their invitation was sent to. If it is on
 * the Invites tab they are signed in with it — the same email then opens their
 * RSVP and decides whether they see the registry.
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
    headers: { "Set-Cookie": await createGuestCookie(invite.email) },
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
  // iPhone: the photo is taller than the screen so that it runs under the
  // clock and Safari's toolbar (see `.gate-page` in app.css), which leaves the
  // page able to scroll a little although nothing is out of view. So a finger
  // doesn't move it — except while the keyboard is up, the page is zoomed, or
  // the form doesn't fit the screen, when dragging is how the form is reached.
  // Once the keyboard has gone the page settles back where it started.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const page = document.querySelector(".gate-page");
    const lift = page
      ? parseFloat(getComputedStyle(page).getPropertyValue("--ios-lift"))
      : 0;
    if (!(lift > 0)) return;
    const view = window.visualViewport;
    // The whole window is showing: no keyboard over it, not zoomed in.
    const whole = () =>
      !view || (view.scale <= 1.01 && view.height >= window.innerHeight - 1);
    const fits = () => {
      const form = formRef.current?.getBoundingClientRect();
      return !!form && form.top >= 0 && form.bottom <= window.innerHeight;
    };
    const hold = (event: TouchEvent) => {
      if (event.touches.length === 1 && event.cancelable && whole() && fits()) {
        event.preventDefault();
      }
    };
    let wasWhole = whole();
    const settle = () => {
      const now = whole();
      if (now && !wasWhole && Math.abs(window.scrollY - lift) > 1) {
        window.scrollTo({ top: lift, behavior: "smooth" });
      }
      wasWhole = now;
    };
    document.addEventListener("touchmove", hold, { passive: false });
    view?.addEventListener("resize", settle);
    return () => {
      document.removeEventListener("touchmove", hold);
      view?.removeEventListener("resize", settle);
    };
  }, []);
  // A recognised email redirects away from /enter: while that loads, the form
  // fades out over the photo (the home page's hero uses the same photo).
  const navigation = useNavigation();
  const checking = navigation.state === "submitting";
  const unlocking =
    navigation.state !== "idle" &&
    navigation.location !== undefined &&
    navigation.location.pathname !== "/enter";

  return (
    <>
    <main
      // Its height is set by `.gate-page` in app.css (min-h-screen is the
      // fallback for browsers without the lvh unit).
      className="gate-page relative z-0 min-h-screen overflow-hidden text-center text-ivory"
      style={{
        textShadow: "0 2px 20px rgb(0 0 0 / 35%)",
        backgroundColor: "#33312b",
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-cover bg-[position:44%_center]"
        style={{
          backgroundImage: `${lockScreenImage ? `url(${JSON.stringify(lockScreenImage)}), ` : ""}linear-gradient(160deg, #6b6558, #33312b)`,
        }}
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/40" />

      {/* The photo darkens towards the bottom, where the form sits: the text
          stays readable and the couple stay in view above it. Fades out with
          the form on the way in. */}
      <div
        aria-hidden
        className={`absolute inset-x-0 bottom-0 -z-10 h-[75%] bg-gradient-to-t from-black/90 via-black/60 to-transparent transition-opacity duration-500 ease-out ${unlocking ? "opacity-0" : ""}`}
      />
      {/* iPhone only (see `.ios-edge` in app.css): if the page is dragged
          back down or up, the photo's top and bottom edges melt into the page
          colour Safari paints beyond them, so neither reads as a bar. */}
      <div aria-hidden className="ios-edge ios-edge-top absolute inset-x-0 top-0 -z-10 h-24" />
      <div aria-hidden className="ios-edge ios-edge-bottom absolute inset-x-0 bottom-0 -z-10 h-24" />

      {/* Sized (`.gate-form-area` in app.css) to keep the form above a phone's
          browser toolbar; the photo behind it is taller. */}
      <div
        className="gate-form-area flex flex-col items-center justify-end px-6"
        style={{
          paddingBottom: "calc(env(safe-area-inset-bottom) + clamp(2rem, 7vh, 4.5rem))",
        }}
      >
      <Form
        ref={formRef}
        method="post"
        // The theme variables are re-pointed to ivory here, as on the burgundy
        // panels, so the field and button below can use the same classes as
        // the RSVP form and come out light-on-dark.
        className={`w-[22rem] max-w-full text-ink transition-opacity duration-500 ease-out [--btn-hover-bg:var(--color-ivory)] [--btn-hover-text:51_49_43] [--color-accent:var(--color-ivory)] [--color-border:var(--color-ivory)] [--color-ink:var(--color-ivory)] [--color-muted:var(--color-ivory)] ${unlocking ? "opacity-0" : ""}`}
        style={{ textShadow: "0 1px 12px rgb(0 0 0 / 45%)" }}
      >
        {redirectTo && (
          <input type="hidden" name="redirectTo" value={redirectTo} />
        )}
        {hash && <input type="hidden" name="hash" value={hash} />}
        {/* The script face used for guest names and the Travel headings. */}
        <p className="font-heroInitial text-[clamp(2.75rem,15vw,3.5rem)] leading-none">Welcome</p>
        {/* This box is as wide as the prompt's text, and the field fills it
            without widening it (`w-0 min-w-full`): the field's line is never
            longer than the words above it. */}
        <div className="mx-auto w-fit max-w-full">
        <p className="mt-5 text-balance text-[0.8125rem] font-medium uppercase leading-relaxed tracking-[0.14em]">
          Let&rsquo;s find your invitation
        </p>
        {/* The RSVP form's field (`inputClass` in RsvpForm.tsx), centred. Text
            stays at least 16px, so iOS Safari doesn't zoom in on focus. */}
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
          className="mt-6 w-0 min-w-full border-0 border-b border-hairline/60 bg-transparent py-2 text-center font-description font-extralight text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-0"
          aria-invalid={actionData?.error ? true : undefined}
          aria-describedby={actionData?.error ? "email-error" : undefined}
        />
        </div>
        {actionData?.error && (
          <p
            id="email-error"
            role="alert"
            className="mt-4 text-balance font-description text-[0.9375rem] leading-snug"
          >
            {actionData.error}
          </p>
        )}
        <button
          type="submit"
          disabled={checking}
          className="btn btn-ghost mt-8 disabled:opacity-70"
          style={{ textShadow: "none" }}
        >
          {checking ? "One moment…" : "Enter"}
        </button>
      </Form>
      </div>
    </main>
    {/* iPhone: start with the photo running under the clock. */}
    <IosLift />
    </>
  );
}
