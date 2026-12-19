/**
 * Single source of truth for the celebration's details. Everything on the
 * site reads from this file, so you only edit here.
 */

export const couple = {
  partnerOne: "Sophia",
  partnerTwo: "Rohit",
  /** Used in <title>, hero, and footer. */
  combined: "Sophia & Rohit",
  hashtag: "#RohitAndSophia",
} as const;

/**
 * The site's own address, with no slash at the end. It goes into the calendar
 * entry and the picture shown when a link to the site is shared. The two
 * scripts in scripts/ carry the same address.
 */
export const siteUrl = "https://sophiarohit.com";

export const wedding = {
  /**
   * ISO 8601 with timezone: the start of the first evening, in Charlotte time
   * (Eastern Daylight Time).
   */
  dateISO: "2027-04-30T17:30:00-04:00",
  dateLong: "April 30 – May 1, 2027",
  dateShort: "04 . 30 . 27",
  city: "Charlotte, North Carolina",
} as const;

/** The opening card's words, around the names: the invitation itself. */
export const invitation = {
  before: "Together with their families,",
  after: ["request the pleasure of your company", "at their wedding celebrations."],
  hosts: "The Lalchandani and Zheng Families",
} as const;

/**
 * Full-bleed background photo for the email gate (`/enter`), e.g.
 * `/images/enter.jpg` (drop the file in `public/images/`). Leave empty for
 * an elegant placeholder gradient until you have a real photo to use.
 */
export const lockScreenImage: string = "/images/landing.webp";

export type WeddingEvent = {
  /** Also the name of this event's fields in the RSVP form. */
  id: string;
  /** The day of the week. It is also this event's column on the Guests tab
   * of the sheet, so changing it starts a new column. */
  day: string;
  date: string;
  /** As guests read it, e.g. "5:30 p.m.". */
  time: string;
  name: string;
  description: string;
  venue: string;
  /** Street address, shown under the venue. */
  address: string;
  /** Search text for the Google Maps "Get Directions" link. */
  mapsQuery: string;
  dressCode: string;
  /** A short line under the dress code. */
  dressNote?: string;
  /** The evening's running order. */
  schedule: { time: string; what: string }[];
  /** Shown with the venue under Getting there. */
  parking?: string;
};

/** The two evenings, in order. Each is answered separately in the RSVP. */
export const events: WeddingEvent[] = [
  {
    id: "friday",
    day: "Friday",
    date: "April 30, 2027",
    time: "5:30 p.m.",
    name: "Mata Ki Chowki & Chunri Rasm",
    description:
      "An evening of devotional music and prayer as the families gather to seek Mata Rani’s blessings for the couple.",
    venue: "Utsav",
    address: "5533 Westpark Drive, Charlotte, NC 28217",
    mapsQuery: "Utsav, 5533 Westpark Drive, Charlotte, NC 28217",
    dressCode: "Traditional Indian attire",
    dressNote: "Please refrain from wearing red.",
    schedule: [
      { time: "5:30 – 6:00 p.m.", what: "Refreshments" },
      { time: "6:00 p.m. onwards", what: "Mata Ki Chowki, followed by dinner" },
    ],
  },
  {
    id: "saturday",
    day: "Saturday",
    date: "May 1, 2027",
    time: "5:30 – 11:00 p.m.",
    name: "Sip, Sway & Celebrate Cocktail Reception",
    description:
      "An evening of cocktails, music, and dancing in honor of Rohit and Sophia.",
    venue: "Grand Bohemian Charlotte",
    address: "201 West Trade Street, Charlotte, NC 28202",
    mapsQuery: "Grand Bohemian Charlotte, Autograph Collection, 201 West Trade Street, Charlotte, NC 28202",
    dressCode: "Black Tie or Indo-Fusion",
    schedule: [
      { time: "5:30 – 7:00 p.m.", what: "Cocktails" },
      { time: "7:00 p.m.", what: "Bride and groom entrance, followed by the program" },
      { time: "7:30 p.m.", what: "Dinner and dancing" },
    ],
    parking:
      "Paid valet parking is available at the Grand Bohemian, and there are other parking garages close by.",
  },
];

/** What holds for both evenings, shown with the events. */
export const eventNotes = [
  "Both gatherings are reserved for adults.",
  "No boxed gifts, please.",
] as const;

export type Faq = {
  question: string;
  answer: string;
};

/**
 * The date replies are due, e.g. "March 1, 2027", shown on the RSVP form, in
 * the questions and in the confirmation email. Leave empty until it is set:
 * the site then names no date.
 */
export const rsvpDeadline: string = "";

export const faqs: Faq[] = [
  {
    question: "Are children invited?",
    answer: "Both gatherings are reserved for adults.",
  },
  ...(rsvpDeadline
    ? [
        {
          question: "When is the RSVP deadline?",
          answer: `Please let us know by ${rsvpDeadline}. You can reply in the RSVP section of this site, and you're welcome to come back and change your reply any time before then.`,
        },
      ]
    : []),
  {
    question: "Is there an end time for the events?",
    answer: "The cocktail reception on Saturday ends at 11:00 p.m.",
  },
];

/**
 * Venmo username for gifts (without the @). Replace with your real handle —
 * the Registry section links to venmo.com/u/<handle>.
 */
export const venmoHandle = "Sophia-Zheng-1";

export type StoryMoment = {
  year: string;
  caption: string;
  /** Path under /public, e.g. "/images/story/2014.jpg". Omit to show a placeholder. */
  photo?: string;
  /** CSS object-position for the square crop, e.g. "50% 0%" to keep heads in frame. */
  focus?: string;
};

/** One entry per year: a photo, a short caption, and an optional crop focus. */
export const story: StoryMoment[] = [
  { year: "2014", caption: "We met freshman year of college at UC Berkeley, when we lived on the same dormitory floor, and started dating in November.", photo: "/images/2014.webp", focus: "50% 0%" },
  { year: "2015", caption: "We took a lot of classes together because we were both EECS majors. We also took our first trip together, to San Diego.", photo: "/images/2015.webp", focus: "50% 45%" },
  { year: "2016", caption: "We both interned at the same company over the summer and got to spend it in Santa Barbara. We also took our first international trip together, to Mexico.", photo: "/images/2016.webp", focus: "65% 50%" },
  { year: "2017", caption: "Rohit graduated college and started working at Wish. It was also the year Rohit was introduced to Odesza, who went on to become one of his favorite music artists.", photo: "/images/2017.webp", focus: "50% 100%" },
  { year: "2018", caption: "Sophia graduated college and we did a big trip to Europe. Sophia moved to San Jose for her job and would drive to San Francisco almost every weekend to see Rohit.", photo: "/images/2018.webp" },
  { year: "2019", caption: "We had a lot of fun going to music festivals, including our first Coachella. Sophia also moved to San Francisco, closing the gap between us.", photo: "/images/2019.webp", focus: "50% 20%" },
  { year: "2020", caption: "Rohit got Coco and we also started learning how to ski in Lake Tahoe.", photo: "/images/2020.webp", focus: "52% 50%" },
  { year: "2021", caption: "We started long distance when Rohit moved to Los Angeles and Sophia moved to New York.", photo: "/images/2021.webp", focus: "50% 60%" },
  { year: "2022", caption: "We took turns flying across the country to visit each other. We also went to our first Tomorrowland, which is still our favorite music festival.", photo: "/images/2022.jpg", focus: "50% 60%" },
  { year: "2023", caption: "We kept up our long distance relationship and found ways to see each other at all kinds of events.", photo: "/images/2023.jpg", focus: "50% 55%" },
  { year: "2024", caption: "Another year of long distance, but we kept finding ways to visit each other and kept traveling the world together, including trips to New Orleans, Switzerland, and Italy.", photo: "/images/2024.webp", focus: "50% 100%" },
  { year: "2025", caption: "We took an incredible trip to Norway to see the northern lights, Rohit moved to New York, ending our long-distance relationship, and we got engaged in Hakone, Japan!", photo: "/images/2025.webp", focus: "50% 90%" },
  { year: "2026", caption: "We started wedding planning and celebrated our engagement. We're so excited to see everyone in 2027 for the wedding!", photo: "/images/2026.webp", focus: "50% 85%" },
];
