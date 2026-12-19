import { data } from "react-router";

import type { Route } from "./+types/new10";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new10/Page";

import "~/new10/new10.css";

/*
 * A tenth new version of the site, to compare with the home page and /new
 * to /new9: a page you travel through. It opens on the home page's own
 * photograph, then scrolling carries you forward over the lake, sideways
 * through the three days and back through the years (everything it is made
 * of is in app/new10; new10.css has the idea). The RSVP form is the home
 * page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionTen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
