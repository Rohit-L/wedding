import { data } from "react-router";

import type { Route } from "./+types/new7";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new7/Page";

import "~/new7/new7.css";

/*
 * A seventh new version of the site, to compare with the home page, /new,
 * /new2 to /new6: the same information, in colours taken from the places
 * and the days of the weekend
 * (everything it is made of is in app/new7; new7.css has the idea). The RSVP
 * form is the home page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionSeven({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
