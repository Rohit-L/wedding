import { data } from "react-router";

import type { Route } from "./+types/new3";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new3/Page";

import "~/new3/new3.css";

/*
 * A third new version of the site, to compare with the home page, /new and
 * /new2: the same information in daylight, opening on a wall of photographs
 * (everything it is made of is in app/new3; new3.css has the idea). The RSVP
 * form is the home page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionThree({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
