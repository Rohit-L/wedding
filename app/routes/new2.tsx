import { data } from "react-router";

import type { Route } from "./+types/new2";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new2/Page";

/*
 * Another way to lay out the home page, kept at this address to compare
 * with it: the same words, colours, typefaces and motion on a wider page
 * (what it is made of is in app/new2). The RSVP form is the home page's own,
 * and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function HomeLaidOutAnew({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
