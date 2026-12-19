import { data } from "react-router";

import type { Route } from "./+types/new12";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new12/Page";

import "~/new12/new12.css";

/*
 * A twelfth new version of the site, to compare with the home page and
 * /new9 to /new11: the site as a run of posters in the home page's burgundy
 * and cream, each part announced in very large capitals that drift as the
 * page passes, and the weekend set like a lineup (everything it is made of
 * is in app/new12; new12.css has the idea). The RSVP form is the home page's
 * own, and posts to the home page as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersionTwelve({ loaderData }: Route.ComponentProps) {
  return <Page showRegistry={loaderData.showRegistry} />;
}
