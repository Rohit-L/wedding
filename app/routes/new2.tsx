import { data } from "react-router";

import type { Route } from "./+types/new2";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/new2/Page";

import "~/new2/new2.css";

/*
 * Another version of the site, kept to compare with the home page (the
 * twelfth of nineteen tried; it was at /new12 until the others were removed):
 * the site as a run of posters in the home page's burgundy and cream, each
 * part announced in very large capitals that drift as the page passes, and
 * the weekend set like a lineup (everything it is made of is in app/new2;
 * new2.css has the idea). The RSVP form is the home page's
 * own, and posts to the home page as it does there.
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
