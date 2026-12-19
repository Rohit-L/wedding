import { data } from "react-router";

import type { Route } from "./+types/new14";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new14/Page";

import "~/new14/new14.css";

/*
 * A fourteenth new version of the site, to compare with the home page and
 * /new9 to /new13: the site told in a few very large sentences, with small
 * photographs set into the lines like words; each opens whole when touched
 * (everything it is made of is in app/new14; new14.css has the idea). The
 * RSVP form is the home page's own, and posts to the home page as it does
 * there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionFourteen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
