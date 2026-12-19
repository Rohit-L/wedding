import { data } from "react-router";

import type { Route } from "./+types/new19";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new19/Page";

import "~/new19/new19.css";

/*
 * A nineteenth new version of the site, to compare with the home page and
 * /new9 to /new18: the formal one. The whole site is the invitation card
 * carried on down the page: one cream card on a darker ground, everything
 * centred, set as the emailed invitation is set (spaced capitals, the two
 * names in script, a short rule between parts), and opening with the
 * invitation's own words (everything it is made of is in app/new19;
 * new19.css has the idea). The RSVP form is the home page's own, and posts
 * to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionNineteen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
