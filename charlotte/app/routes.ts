import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("enter", "routes/enter.tsx"),
  // The home page as it was before /new's design took its place.
  route("old", "routes/old.tsx"),
  // The home page with the opening it was first drawn with, a spread.
  route("new", "routes/new.tsx"),
  // Another: the same content as one ribbon travelled from left to right.
  route("new2", "routes/new2.tsx"),
  // Another: a white page with black lettering, opening like a cover.
  route("new3", "routes/new3.tsx"),
  // Another: blush and wine, with more of it moving.
  route("new4", "routes/new4.tsx"),
  // Another: marigold and black, a title page the rest comes up over.
  route("new5", "routes/new5.tsx"),
  // Another: an evening page, midnight blue with ivory lettering.
  route("new6", "routes/new6.tsx"),
  // The wedding as a calendar entry, for the "Add to calendar" links.
  route("wedding.ics", "routes/calendar.ts"),
  // Where the home page reports that a guest has it open (the Visits tab).
  route("visit", "routes/visit.ts"),
  // The couple's own page: who has answered (lib/hosts.server.ts).
  route("replies", "routes/replies.tsx"),
] satisfies RouteConfig;
