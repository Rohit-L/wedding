import type { Route } from "./+types/new4";

import { requireGuestForPage } from "~/lib/auth.server";
import { New4Page } from "~/new4/Page";

// The photograph seen whole and the way words arrive are the home page's
// (site.css); everything else this page looks like is in new4.css.
import "~/site/site.css";
import "~/new4/new4.css";

/**
 * `/new4`: the home page's content in blush and wine, with more of it moving,
 * to compare with it. Signed-in guests only, like the home page. Its RSVP
 * form posts to the home page's action, so a reply made here is saved in the
 * same way.
 */
export async function loader({ request }: Route.LoaderArgs) {
  await requireGuestForPage(request);
  return null;
}

export default function New4() {
  return <New4Page />;
}
