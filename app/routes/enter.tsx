import {
  Form,
  redirect,
  useActionData,
  useNavigation,
  useSearchParams,
} from "react-router";

import type { Route } from "./+types/enter";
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

export function meta() {
  return [{ title: `${couple.combined} · Private Celebration` }];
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

  // Send the guest back to wherever they were headed before the gate
  // (e.g. a /rsvp link from an invitation). Validated to same-site paths.
  return redirect(safeRedirect(form.get("redirectTo")), {
    headers: { "Set-Cookie": await createGuestCookie(invite.email) },
  });
}

export default function Enter() {
  const actionData = useActionData() as ActionData;
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "";
  // A recognised email redirects away from /enter: while that loads, the form
  // fades out over the photo (the home page's hero uses the same photo).
  const navigation = useNavigation();
  const checking = navigation.state === "submitting";
  const unlocking =
    navigation.state !== "idle" &&
    navigation.location !== undefined &&
    navigation.location.pathname !== "/enter";

  return (
    <main
      className="relative flex min-h-screen z-0 flex-col items-center justify-center overflow-hidden px-6 text-center text-ivory"
      // lvh: cover the tallest screen on phones (100vh can fall short there).
      style={{
        textShadow: "0 2px 20px rgb(0 0 0 / 35%)",
        minHeight: "100lvh",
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

      <Form
        method="post"
        className={`w-80 max-w-full transition-opacity duration-500 ease-out ${unlocking ? "opacity-0" : checking ? "opacity-60" : ""}`}
      >
        {redirectTo && (
          <input type="hidden" name="redirectTo" value={redirectTo} />
        )}
        <label htmlFor="email" className="sr-only">
          The email your invitation was sent to
        </label>
        {/* 16px text, so iOS Safari doesn't zoom in on focus. */}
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
          defaultValue={actionData?.email}
          className="w-full border-0 border-b border-ivory/40 bg-transparent py-2 text-center text-base text-ivory placeholder:text-ivory/70 focus:border-ivory focus:outline-none focus:ring-0"
          aria-invalid={actionData?.error ? true : undefined}
          aria-describedby={actionData?.error ? "email-error" : "email-hint"}
        />
        {actionData?.error ? (
          <p id="email-error" role="alert" className="mt-3 text-sm text-ivory/90">
            {actionData.error}
          </p>
        ) : (
          <p id="email-hint" className="mt-3 text-sm text-ivory/80">
            Enter the email your invitation was sent to.
          </p>
        )}
      </Form>
    </main>
  );
}
