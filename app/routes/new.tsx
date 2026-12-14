import { data } from "react-router";

import type { Route } from "./+types/new";

import { requireGuestForPage } from "~/lib/auth.server";
import { Opening } from "~/new/Opening";
import { Story } from "~/new/Story";
import { Weekend } from "~/new/Weekend";
import {
  Close,
  Credits,
  Logistics,
  Nav,
  Questions,
  RegistryPanel,
  RsvpPanel,
  Strip,
  Welcome,
} from "~/new/parts";

import "~/new/new.css";

/*
 * A second version of the site, to compare with the home page: the same
 * information, carried by real film and photographs of the lake and the
 * venues (everything it is made of is in app/new; new.css has the idea). The RSVP form is the home page's own, and posts to the home page
 * as it does there.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export default function NewVersion({ loaderData }: Route.ComponentProps) {
  const { showRegistry } = loaderData;
  return (
    <div className="nv">
      <Nav showRegistry={showRegistry} />
      <main id="main">
        <Opening />
        <Welcome />
        <Strip />
        <Weekend />
        <Logistics />
        <RsvpPanel />
        {showRegistry && <RegistryPanel />}
        <Story />
        <Questions />
        <Close />
      </main>
      <Credits />
    </div>
  );
}
