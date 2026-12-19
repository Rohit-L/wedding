import { data } from "react-router";

import type { Route } from "./+types/new17";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new17/Page";

import "~/new17/new17.css";

/*
 * A seventeenth new version of the site, to compare with the home page and
 * /new9 to /new16: photographs laid over one another, the way prints lie on
 * a table. Each part has one large photograph with one or two smaller ones
 * overlapping its corners, on a sheet of quiet colour, and its words beside
 * (everything it is made of is in app/new17; new17.css has the idea). The
 * RSVP form is the home page's own, and posts to the home page as it does
 * there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionSeventeen({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
