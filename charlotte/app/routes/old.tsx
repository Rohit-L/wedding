import type { Route } from "./+types/old";

import { requireGuestForPage } from "~/lib/auth.server";
import { Page } from "~/site/Page";

import "~/site/site.css";

/**
 * `/old`: the home page as it was before /new's design took its place
 * (app/site/Page.tsx), kept to compare. Signed-in guests only, like the home
 * page. Its RSVP form posts to the home page's action, so a reply made here
 * is saved in the same way.
 */
export async function loader({ request }: Route.LoaderArgs) {
  await requireGuestForPage(request);
  return null;
}

export default function Old() {
  return <Page />;
}
