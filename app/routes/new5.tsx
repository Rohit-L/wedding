import { data } from "react-router";

import type { Route } from "./+types/new5";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new5/Page";

import "~/new5/new5.css";

/*
 * A fifth new version of the site, to compare with the home page, /new,
 * /new2, /new3 and /new4: the same information, led by the lake and the two
 * venues, with more of it in motion
 * (everything it is made of is in app/new5; new5.css has the idea). The RSVP
 * form is the home page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionFive({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
