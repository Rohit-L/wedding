import { data } from "react-router";

import type { Route } from "./+types/new18";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new18/Page";

import "~/new18/new18.css";

/*
 * An eighteenth new version of the site, to compare with the home page and
 * /new9 to /new17: the site in the order things happen. One line runs down
 * the page from 2014 to the wedding: the years of our story, then 2027, the
 * day to reply by, and the three days, each hung on the line by its date.
 * The whole page is the home page's burgundy (everything it is made of is in
 * app/new18; new18.css has the idea). The RSVP form is the home page's own,
 * and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionEighteen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
