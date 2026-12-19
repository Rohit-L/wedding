import { data } from "react-router";

import type { Route } from "./+types/new4";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new4/Page";

import "~/new4/new4.css";

/*
 * A fourth version of the site, to compare with the home page and /new to
 * /new3: written large. The home page's script, which it keeps for a few
 * names, is here the whole voice: the two names are written by the pen
 * across the full width under the opening photograph, each part's name is
 * in script as wide as the screen, and "See you in Como" is written at the
 * end (everything it is made of is in app/new4; new4.css has the idea). The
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

export default function NewVersionFour({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
