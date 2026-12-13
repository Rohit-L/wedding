import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("enter", "routes/enter.tsx"),
  // The wedding as a calendar entry, for the "Add to calendar" links.
  route("wedding.ics", "routes/calendar.ts"),
  // Where the home page reports that a guest has it open (the Visits tab).
  route("visit", "routes/visit.ts"),
  // Layouts being tried side by side with the home page; not linked from
  // anywhere. See routes/try-chapters.tsx, try-pages.tsx and try-split.tsx.
  route("try/chapters", "routes/try-chapters.tsx"),
  route("try/pages/:page?", "routes/try-pages.tsx"),
  route("try/split", "routes/try-split.tsx"),
] satisfies RouteConfig;
