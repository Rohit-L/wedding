import { data } from "react-router";

import type { Route } from "./+types/new8";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new8/Page";

import "~/new8/new8.css";

/*
 * An eighth new version of the site, to compare with the home page, /new,
 * /new2 to /new7: the same information on a black and white page with the
 * photographs in colour, the home page's red for an accent, and more of it
 * in motion (everything it is made of is in app/new8; new8.css has the
 * idea). The RSVP form is the home page's own, and posts to the home page as
 * it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionEight({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
