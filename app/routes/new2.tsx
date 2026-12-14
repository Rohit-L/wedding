import { data } from "react-router";

import type { Route } from "./+types/new2";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new2/Page";

import "~/new2/new2.css";

/*
 * A second new version of the site, to compare with the home page and with
 * /new: the same information as a typographic poster, with the film and
 * photographs seen through its lettering (everything it is made of is in
 * app/new2; new2.css has the idea). The RSVP form is the home page's own,
 * and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionTwo({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
