import { data } from "react-router";

import type { Route } from "./+types/new13";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new13/Page";

import "~/new13/new13.css";

/*
 * A thirteenth new version of the site, to compare with the home page and
 * /new9 to /new12: the site as a stack of sheets. Each part is a sheet of
 * paper in its own quiet colour that slides up over the one before it, the
 * three days arriving photograph first, and the last sheet lifts away to
 * leave the lake (everything it is made of is in app/new13; new13.css has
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

export default function NewVersionThirteen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
