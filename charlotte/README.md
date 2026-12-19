# Rohit & Sophia · Charlotte Wedding Website

The site for the Charlotte wedding, built with
[React Router v7](https://reactrouter.com/) (framework mode, SSR) and
[Tailwind CSS](https://tailwindcss.com/). It began as a copy of the couple's
other wedding site (at the top of this repository) and runs on its own: its own
guest sheet, its own Vercel project, its own domain (`sophiarohit.com`). The
email gate, the RSVP form, the Google Sheet storage, the confirmation emails,
the invitation links and the replies page all work as they do there. Never
point this site at the other site's sheet.

The page itself is in [`app/new`](app/new) (`Page.tsx`, `new.css`), and
opens on the photograph the sign-in page shows
([`app/site/Opening.tsx`](app/site/Opening.tsx), `site.css`). `/new` is the
same page with the opening it was first drawn with, a spread, and `/old`
([`app/site/Page.tsx`](app/site/Page.tsx)) is the home page as it was before
this design took its place. Other designs of the same content, to compare,
are at `/new2` ([`app/new2`](app/new2)), which
is travelled from left to right instead of down the page, `/new3`
([`app/new3`](app/new3)), a white page with black lettering, `/new4`
([`app/new4`](app/new4)), blush and wine with more of it moving, `/new5`
([`app/new5`](app/new5)), marigold and black, opening on a title page that
the rest comes up over, and `/new6` ([`app/new6`](app/new6)), an evening
page in midnight blue. Its
photographs are the engagement photos in `public/images/engagement`.

## Still to set

- **Who to contact on the day**: once known, add the question and its answer
  to `faqs` in [`app/data/wedding.ts`](app/data/wedding.ts).
- **The guests**, on the sheet's Invites tab.

## Editing your details

All content lives in one place — edit [`app/data/wedding.ts`](app/data/wedding.ts):

- **Couple & date** — names, hashtag, the dates (they drive the countdown), city.
- **The opening photo** — `public/images/opening.webp` (wide) and
  `opening-tall.webp` (for a screen held upright). The sign-in page and the
  home page both open on it (`app/site/OpeningPhoto.tsx`).
- **The two evenings** — the list of `events`: day, date, time, name,
  description, venue and address (with its map link), dress code, running
  order and parking. Each event is answered separately in the RSVP and has
  its own column on the sheet, named for its day.
- **FAQ** entries.

The visual theme (the "Editorial" palette and fonts) is defined as CSS
variables at the top of [`app/app.css`](app/app.css) — change those to
re-theme the whole site.

## Email gate

The whole site sits behind an email screen at
[`app/routes/enter.tsx`](app/routes/enter.tsx). A guest enters **the email
address their invitation was sent to**; if it is on the sheet's **Invites** tab
they are signed in (a signed session cookie remembers the email for 180 days).
Every other route requires that session (checked in each route's
`loader`/`action` via [`requireGuest`](app/lib/auth.server.ts)).

The email does two things:

- **Lets them in.** An email that isn't on the Invites tab is turned away.
  Someone removed from the tab later is signed out on their next visit.
- **Opens their RSVP.** The RSVP form loads for that email automatically — no
  second lookup. A "Use a different email" link under the form signs them out.

This keeps out search engines and casual passers-by; it isn't meant to
withstand someone who knows a guest's email.

**Set `SESSION_SECRET`** (see [`.env.example`](.env.example)) to a long random
string in production. The session cookie carries the guest's email, so without
a secret it could be forged to open any household's RSVP. It's optional for
local dev.

Without Google Sheets configured, local dev accepts any email (as the sample
invite); production refuses to let anyone in.

### Invitation links

Guests don't have to type their email at all if they arrive by the link in
their invitation. Each household has its own link, which signs them in:

```
npx tsx --env-file=.env scripts/build-invitations.ts
```

builds one invitation email per household in `emails/out/` (git-ignored), each
with that household's link, plus `invitations.csv` listing them. The script
only reads the sheet. It then asks the live site whether it recognises one of
the links and says so; send nothing until it does.

A link carries a code, never the email. The code is worked out from the email
and the sheet's id (`GOOGLE_SHEET_ID`), so the site and the script agree as
long as they read the same sheet, and nothing is stored. Moving the guest list
to another sheet retires every link already sent; a guest with an old link
simply lands on the sign-in page and types their email. The RSVP
confirmation email uses the same link. See
[`app/lib/invite-link.server.ts`](app/lib/invite-link.server.ts).

Whoever has a link is let in as that household, so forwarding the invitation
forwards access, just as telling someone the email would.

## RSVP: invites & guests → Google Sheet

A guest has already entered **the email address their invitation was sent
to** at the email gate, so the RSVP opens for them automatically. The site looks
that email up on the sheet's **Invites** tab and shows a form listing everyone
invited under it — accept/decline per guest for each evening,
prefilled with any previous answers so a household can come back and change
their response. Submitting **adds or updates one row per guest on the Guests
tab**.

The sheet needs **two tabs**. You only maintain the second one:

| Tab | Purpose | Columns |
| --- | --- | --- |
| **1st — Guests** | Responses — written by the site, one row per person who has responded | `Timestamp`, `Name`, `Email`, `Friday`, `Saturday` |
| **2nd — Invites** | Your guest list — one row per invited person | `Full Name`, `Email` |

On the Invites tab, add **one row per person**. The `Email` is what ties a
household together: everyone who shares an email is on the same invitation and
appears together on the form, listed by their `Full Name`. Only `Full Name`
and `Email` are required — extra columns are ignored. Emails are matched
case-insensitively.

The Invites tab is re-read at most once a minute, so a change takes up to a
minute to reach guests who are already on the site. This site has no registry
section.

Leave the Guests tab's rows alone — the site fills it in. The first time a
household responds, a row is added for each person (with `Name` and `Email`
copied from the Invites tab); when they change their answers later, those same
rows are updated in place. `Friday` and `Saturday` hold that person's `Yes`
or `No` for each evening (the columns are named for the days of the `events`
in `app/data/wedding.ts`); `Timestamp` records when the household last
responded. The site writes this header row itself when the tab's first row
is empty. If the tab already has a header row, it must have `Timestamp`,
`Name` and `Email`; the site adds any event column that is missing after the
columns already there, and leaves the rest of the row alone. Someone with no
row on the Guests tab simply hasn't responded yet.

The site also keeps a **Visits** tab, which it adds itself the first time a
guest opens the site. It is a log: one row per visit, newest at the bottom,
with `Time` (New York time), `Email`, `Names` and `Device`. A visit is counted
when a signed-in guest opens the home page, at most once every half hour per
browser, so reloading doesn't add rows. The site only ever adds rows here; to
start afresh, delete the rows (or the whole tab) and it begins again.

Responses are matched to people by email + name. If you rename someone on the
Invites tab after they've responded, their next submission adds a new row
under the new name and the old row is left for you to delete — the site never
deletes rows.

If a tab's first row is blank the header row is seeded automatically; if a tab
is missing required columns, writes fail loudly rather than corrupting your
data.

The RSVP form is a section of the home page (`/#rsvp`, linked from the nav's
RSVP button). It posts to the home route's `action` (intents `lookup` and
`submit`), handled in
[`app/lib/rsvp-action.server.ts`](app/lib/rsvp-action.server.ts), which always
uses the signed-in guest's email (never one sent with the form), validates
everything and calls
[`lookupInvite` / `saveInviteRsvp`](app/lib/rsvp-store.server.ts). If the
submitted guests aren't exactly the people on the invitation (per the Invites
tab), nothing is written and the guest is asked to try again. After submitting, the guest sees
a confirmation with a "Back to home" button (and can still make changes).

Behavior when something isn't set up:

- **Local dev with no credentials** — any email gets in and brings up a *sample invitation*
  (two placeholder guests) so you can exercise the whole flow, and submissions
  are logged to the server console.
- **Production with missing credentials or a failed write** — the guest sees a
  "please try again" message (never a false confirmation) and the full
  submission is logged so it's recoverable.

### One-time setup

1. **Create a Google Cloud project** and enable the **Google Sheets API**
   (APIs & Services → Library → "Google Sheets API" → Enable).
2. **Create a service account** (APIs & Services → Credentials → Create
   credentials → Service account). Then, on that service account, create a
   **JSON key** (Keys → Add key → JSON) and download it.
3. **Create your Google Sheet** with the two tabs described above (Guests
   first, Invites second — fill in Invites, leave Guests empty) and **share it** with the service account's email
   (the `client_email` in the JSON, ending in `…iam.gserviceaccount.com`) as
   an **Editor**.
4. **Set the environment variables** (copy [`.env.example`](.env.example) to
   `.env` for local dev, and add the same values in your Vercel project
   settings for production):

   - `GOOGLE_SERVICE_ACCOUNT_EMAIL` — the `client_email` from the JSON.
   - `GOOGLE_PRIVATE_KEY` — the `private_key` from the JSON, on one line with
     its `\n` escapes preserved and wrapped in double quotes.
   - `GOOGLE_SHEET_ID` — the id in the sheet URL
     (`.../spreadsheets/d/THIS_PART/edit`).

The secrets are only ever read in
[`app/lib/rsvp-store.server.ts`](app/lib/rsvp-store.server.ts); the `.server.ts`
suffix keeps them out of the client bundle.

## RSVP confirmation emails

After a household RSVPs (or changes their response), the site emails the
invitation's address a summary: each guest's answer for each evening, and a
link back to make changes.

The email is sent from your own Gmail account over Gmail's SMTP server, so
each one appears in that account's Sent folder and replies come back to its
inbox. It is a courtesy on top of the RSVP: it only goes out once the response
is saved to the sheet, and if it fails to send the guest still sees their
confirmation (the failure is logged).

### One-time setup

1. Turn on **2-Step Verification** for the Gmail account
   (<https://myaccount.google.com/security>).
2. Create an **app password** at <https://myaccount.google.com/apppasswords>
   — a 16-character password just for this site, which you can revoke any
   time without touching the account's real password.
3. **Set the environment variables** in `.env` for local dev and in your
   Vercel project settings for production:

   - `GMAIL_USER` — the Gmail address to send from.
   - `GMAIL_APP_PASSWORD` — the app password from step 2.

Leave them unset and no emails are sent. Note that with them set in `.env`,
RSVPs submitted on your local dev server send real emails too.

Each reply also sends **you** a short notice (who accepts, who declines, what
they wrote), from the same account. It goes to that Gmail account's own inbox
unless `RSVP_NOTIFY_TO` names one or more other addresses (comma-separated);
`RSVP_NOTIFY_TO=off` turns the notices off. Replying to a notice writes to
the household.

The credentials are only read in
[`app/lib/email.server.ts`](app/lib/email.server.ts).

## Development

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173` (`npm run dev -- --port 5174` to run
it beside the couple's other site).

## Building for production

```bash
npm run build
npm start
```

This project is configured for deployment on Vercel via `@vercel/react-router`.
Its Vercel project (`wedding-charlotte`) is connected to this repository with
`charlotte` as its root directory, so it builds this folder only; a push to
`main` that changes something in this folder deploys it.

## Type checking

```bash
npm run typecheck
```
