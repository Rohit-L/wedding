import { data } from "react-router";

import type { Route } from "./+types/new11";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new11/Page";

import "~/new11/new11.css";

/*
 * An eleventh new version of the site, to compare with the home page and
 * /new9 to /new10: the site as one letter from the two of them, with what a
 * guest needs to look up as notes in its margin, and their names signed by a
 * pen where it ends (everything it is made of is in app/new11; new11.css has
 * the idea). The RSVP form is the home page's own, and posts to the home
 * page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionEleven({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
