import { data } from "react-router";

import type { Route } from "./+types/new9";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new9/Page";

/*
 * The home page as it stood at commit 9db92e8 (the morning of 14 December
 * 2026), kept at this address to compare with the home page as it is now
 * (what it is made of is in app/new9; Page.tsx says which parts are copies).
 * The RSVP form is the home page's own, and posts to the home page as it
 * does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function HomeAsItWas({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
