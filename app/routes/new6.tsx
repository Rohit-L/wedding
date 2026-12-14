import { data } from "react-router";

import type { Route } from "./+types/new6";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new6/Page";

import "~/new6/new6.css";

/*
 * A sixth new version of the site, to compare with the home page, /new,
 * /new2 to /new5: the same information, with its photographs hung in depth
 * and moved in three dimensions
 * (everything it is made of is in app/new6; new6.css has the idea). The RSVP
 * form is the home page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionSix({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
