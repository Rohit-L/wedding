import { data } from "react-router";

import type { Route } from "./+types/new3";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new3/Page";

/*
 * The home page's own layout, made easier to read, kept at this address to
 * compare with it: a wider page and larger words (what it is made of is in
 * app/new3). The RSVP form is the home page's
 * own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function HomeEasierToRead({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
