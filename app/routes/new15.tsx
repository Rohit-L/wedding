import { data } from "react-router";

import type { Route } from "./+types/new15";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new15/Page";

import "~/new15/new15.css";

/*
 * A fifteenth new version of the site, to compare with the home page and
 * /new9 to /new14: the site as the questions a guest asks, each set large
 * and light and answered in one bold line, in a plain sans (everything it
 * is made of is in app/new15; new15.css has the idea). The RSVP form is the
 * home page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionFifteen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
