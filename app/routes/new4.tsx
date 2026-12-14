import { data } from "react-router";

import type { Route } from "./+types/new4";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new4/Page";

import "~/new4/new4.css";

/*
 * A fourth new version of the site, to compare with the home page, /new,
 * /new2 and /new3: the same information in black and white, built from the
 * engagement photographs, with colour only in the photograph being looked at
 * (everything it is made of is in app/new4; new4.css has the idea). The RSVP
 * form is the home page's own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionFour({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
