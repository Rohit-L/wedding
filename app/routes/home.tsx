import type { Route } from "./+types/home";

import { DressCode } from "~/components/DressCode";
import { Faq } from "~/components/Faq";
import { Hero } from "~/components/Hero";
import { OurStory } from "~/components/OurStory";
import { Registry } from "~/components/Registry";
import { Rsvp } from "~/components/Rsvp";
import { Schedule } from "~/components/Schedule";
import { SiteNav } from "~/components/SiteNav";
import { Travel } from "~/components/Travel";
import { requireUnlocked } from "~/lib/auth.server";

export async function loader({ request }: Route.LoaderArgs) {
  await requireUnlocked(request);
  return null;
}

export default function Home() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <Hero />
        <Schedule />
        <DressCode />
        <Travel />
        <Rsvp />
        <Registry />
        <OurStory />
        <Faq />
      </main>
    </>
  );
}
