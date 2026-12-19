import { data } from "react-router";

import type { Route } from "./+types/new16";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new16/Page";

import "~/new16/new16.css";

/*
 * A sixteenth new version of the site, to compare with the home page and
 * /new9 to /new15: the site as one ruled grid of tiles, each holding one
 * thing (a photograph, the date, a month with the days marked, one event,
 * one hotel), in the home page's burgundy and cream (everything it is made
 * of is in app/new16; new16.css has the idea). The RSVP form is the home
 * page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionSixteen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
