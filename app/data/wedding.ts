/**
 * Single source of truth for all wedding content.
 *
 * This is template/placeholder data — replace the values below with your real
 * details. Everything on the site reads from this file, so you only edit here.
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
 * entry and the picture shown when a link to the site is shared. TO SET: this
 * is a stand-in until the Charlotte site has its domain. The two scripts in
 * scripts/ carry the same address and need the same change.
 */
export const siteUrl = "https://charlotte.example";

export const wedding = {
  /**
   * ISO 8601 with timezone — drives the countdown timer. Counts down to the
   * start of the first day's festivities, in Lake Como time (CEST).
   */
  dateISO: "2027-09-17T16:30:00+02:00",
  dateLong: "September 17–18, 2027",
  dateShort: "09 . 17 . 27",
  city: "Lake Como, Italy",
} as const;

/**
 * Full-bleed hero background photo, e.g. `/images/hero.jpg` (drop the file
 * in `public/images/`). Leave empty for an elegant placeholder gradient
 * until you have a real photo to use.
 */
export const heroImage: string = "/images/landing.webp";

/**
 * Full-bleed background photo for the email gate (`/enter`), e.g.
 * `/images/enter.jpg` (drop the file in `public/images/`). Leave empty for
 * an elegant placeholder gradient until you have a real photo to use.
 */
export const lockScreenImage: string = "/images/landing.webp";

export type WeddingEvent = {
  id: string;
  day: string;
  date: string;
  name: string;
  /** Omit until the venue is announced; the schedule then hides the line. */
  venue?: string;
  dressCode: string;
  description?: string;
  /** Guests are welcome but not expected; the schedule tags it "Optional". */
  optional?: boolean;
};

/**
 * Times and descriptions are intentionally omitted until they're finalized —
 * the schedule shows each day's venue, attire, and running order only.
 */
export const events: WeddingEvent[] = [
  {
    id: "welcome-cocktails",
    day: "Thursday",
    date: "September 16, 2027",
    name: "Welcome Cocktails",
    venue: "To be announced",
    dressCode: "Cocktail",
    optional: true,
    description:
      "Join us for an evening of cocktails to welcome all our guests. We are so grateful to all of you for traveling to celebrate with us.",
  },
  {
    id: "welcome-aperitivo",
    day: "Friday",
    date: "September 17, 2027",
    name: "Welcome Aperitivo",
    venue: "Villa Pizzo",
    dressCode: "Black Tie Optional",
    description:
      "Enjoy a drink on arrival at Villa Pizzo before the ceremony begins.",
  },
  {
    id: "ceremony",
    day: "Friday",
    date: "September 17, 2027",
    name: "Ceremony",
    venue: "Villa Pizzo",
    dressCode: "Black Tie Optional",
    description:
      "We exchange vows on the Villa Pizzo terrace overlooking Lake Como. This is a phone-free ceremony, so please keep your phones and cameras put away.",
  },
  {
    id: "friday-cocktails",
    day: "Friday",
    date: "September 17, 2027",
    name: "Cocktail Hour",
    venue: "Villa Pizzo",
    dressCode: "Black Tie Optional",
    description:
      "Drinks and hors d'oeuvres in the gardens of Villa Pizzo.",
  },
  {
    id: "friday-reception",
    day: "Friday",
    date: "September 17, 2027",
    name: "Dinner & Reception",
    venue: "Villa Pizzo",
    dressCode: "Black Tie Optional",
    description:
      "A seated dinner in the Villa Pizzo glass house followed by toasts and dancing.",
  },
  {
    id: "baraat",
    day: "Saturday",
    date: "September 18, 2027",
    name: "Baraat",
    venue: "Castello Durini",
    dressCode: "Indian Formal",
    description:
      "The groom's entrance, with music and dancing. Family and friends of the groom escort him to the wedding venue. This is a lively and celebratory event. Light bites and beverages will be served.",
  },
  {
    id: "jai-mala",
    day: "Saturday",
    date: "September 18, 2027",
    name: "Jai Mala",
    venue: "Castello Durini",
    dressCode: "Indian Formal",
    description:
      "The bride and groom exchange flower garlands to symbolize their unity. This is a phone-free event, so please keep your phones and cameras put away.",
  },
  {
    id: "saturday-cocktails",
    day: "Saturday",
    date: "September 18, 2027",
    name: "Cocktail Hour",
    venue: "Castello Durini",
    dressCode: "Indian Formal",
    description:
      "Drinks and hors d'oeuvres on the grounds of Castello Durini.",
  },
  {
    id: "saturday-reception",
    day: "Saturday",
    date: "September 18, 2027",
    name: "Dinner & Reception",
    venue: "Castello Durini",
    dressCode: "Indian Formal",
    description:
      "A family-style dinner consisting of Indian and Chinese cuisine in the gardens of Castello Durini.",
  },
];

/** Short notes shown under a dress code's heading on the Dress Code section. */
export const dressCodeNotes: Record<string, string> = {
  Cocktail:
    "Smart clothing, like a suit or dress shirt and tie, and knee-length dresses.",
  "Black Tie Optional":
    "Our first day of celebration is black tie optional. Gentlemen are encouraged to wear tuxedos or dark suits, and ladies are invited to wear long, elegant dresses.",
  "Indian Formal":
    "Our Saturday celebration honors Indian tradition and festivity, and we encourage bright and vibrant colors. Gentlemen are invited to wear an Indo-Western suit, a Jodhpuri (bandhgala) suit, or a dressy kurta set paired with a Nehru jacket, and ladies are welcome to wear lehengas or sarees. Formal attire from your own culture, like a qipao, is also welcome. If you need any help with the dress code, just reach out to us.",
};

/** Where to rent or buy attire, shown under a dress code's note. */
export const dressCodeShopping: Record<
  string,
  {
    intro: string;
    groups: { heading: string; links: { name: string; url: string }[] }[];
  }
> = {
  "Indian Formal": {
    intro:
      "To help you find attire for this day, here are some places to rent or buy Indian formal wear.",
    groups: [
      {
        heading: "Rent",
        links: [
          { name: "Pickle", url: "https://www.shoponpickle.com" },
          { name: "Aayka Fashion", url: "https://aaykafashion.com" },
        ],
      },
      {
        heading: "Buy",
        links: [
          { name: "Lashkaraa", url: "https://www.lashkaraa.com" },
          { name: "Pernia's", url: "https://www.perniaspopupshop.com" },
          { name: "Kalki", url: "https://www.kalkifashion.com" },
        ],
      },
    ],
  },
};

export type MealOption = {
  id: string;
  name: string;
  description: string;
};

export const mealOptions: MealOption[] = [
  {
    id: "chicken",
    name: "Herb-Roasted Chicken",
    description: "Free-range chicken, lemon-thyme jus, seasonal vegetables.",
  },
  {
    id: "salmon",
    name: "Pan-Seared Salmon",
    description: "Wild salmon, citrus beurre blanc, charred asparagus.",
  },
  {
    id: "vegetarian",
    name: "Wild Mushroom Risotto",
    description: "Arborio rice, forest mushrooms, parmesan (vegetarian).",
  },
  {
    id: "kids",
    name: "Kids' Plate",
    description: "Buttered pasta and fresh fruit for our littlest guests.",
  },
];

export type Venue = {
  /** Which day of the celebration happens here. */
  day: string;
  name: string;
  /** Search text for the Google Maps "Get Directions" link. */
  mapsQuery: string;
};

export const venues: Venue[] = [
  {
    day: "Friday",
    name: "Villa Pizzo",
    mapsQuery: "Villa Pizzo, Italy",
  },
  {
    day: "Saturday",
    name: "Castello Durini",
    mapsQuery: "Castello Durini, Italy",
  },
];

export type Hotel = {
  name: string;
  /** Street address, shown on the card so guests can match their booking. */
  address: string;
  website: string;
  /** Full name + address, so Google Maps opens this exact hotel. */
  mapsQuery: string;
  /** Exact Google Maps place link; used instead of `mapsQuery` when set. */
  mapsUrl?: string;
};

export const hotels: Hotel[] = [
  {
    name: "Hotel Como",
    address: "Via Mentana, 28, 22100 Como CO",
    website: "https://www.hcomo.it/en",
    mapsQuery: "Hotel Como, Via Mentana, 28, 22100 Como CO, Italy",
  },
  {
    name: "The Padel Resort",
    address: "Via Pasquale Paoli, 55, 22100 Como CO",
    website: "https://thepadelresort.it/hotel/",
    mapsQuery: "The Padel Resort, Via Pasquale Paoli, 55, 22100 Como CO, Italy",
  },
  {
    name: "B&B Hotel Como",
    address: "Via Pasquale Paoli, 21, 22100 Como CO",
    website: "https://www.hotel-bb.com/en/hotel/como-camerlata",
    mapsQuery: "B&B Hotel Como, Via Pasquale Paoli, 21, 22100 Como CO, Italy",
    mapsUrl: "https://maps.app.goo.gl/FFRm3EDq8x8N45nLA",
  },
  {
    name: "Albergo Le Due Corti",
    address: "Piazza Vittoria, 12, 22100 Como CO",
    website: "https://hotelduecorti.com/en/",
    mapsQuery: "Albergo Le Due Corti, Piazza Vittoria, 12, 22100 Como CO, Italy",
    mapsUrl:
      "https://www.google.com/maps/place/Albergo+le+Due+Corti/@45.8061693,9.0858776,17z/data=!4m9!3m8!1s0x47869c35b1340ae3:0x7e6e9944d8396032!5m2!4m1!1i2!8m2!3d45.8061693!4d9.0858776!16s%2Fg%2F1td7s1lm",
  },
];

export type Faq = {
  question: string;
  answer: string;
};

/** Deadline shown on the RSVP form. */
export const rsvpDeadline = "March 1, 2027";

export const faqs: Faq[] = [
  {
    question: "Can I bring a plus-one?",
    answer:
      "Your invitation will specify the guests in your party. If you have questions, please reach out to us directly.",
  },
  {
    question: "Are kids welcome?",
    answer:
      "As much as we love your little ones, we've decided to keep our celebration an adults-only affair, except for those specifically included on your invitation. We hope this gives you a chance to relax and celebrate with us!",
  },
  {
    question: "Are pets allowed?",
    answer:
      "Our wedding venues have strict restrictions on pets. Only pets of the bride and groom are allowed.",
  },
  {
    question: "When is the RSVP deadline?",
    answer: `Please let us know by ${rsvpDeadline}. You can RSVP in the RSVP section of this site using the email address your invitation was sent to, and you're welcome to come back and update your response any time before then.`,
  },
  {
    question: "Do I need to book my own hotel?",
    answer:
      "Yes, guests are responsible for booking their own accommodations. The wedding party and family will be staying at Hotel Como and The Padel Resort, and we suggest booking nearby, since shuttle service will be provided back to those hotels at the end of each wedding day. You'll find these and a few other nearby hotels under Logistics.",
  },
  {
    question: "Will transportation be provided?",
    answer:
      "Yes, shuttle service will be provided back to Hotel Como and The Padel Resort at the end of each wedding day. Exact timing and pick-up details will follow closer to the date.",
  },
  {
    question: "How do I get from Milan to Lake Como?",
    answer:
      "Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como.",
  },
  {
    question: "When should I arrive and leave?",
    answer:
      "Welcome cocktails on Thursday are an optional event, but we'd love to host you if you're able to join us. Our wedding celebrations take place on Friday and Saturday, so please plan to depart on Sunday. Exact timing of events and details to come.",
  },
  {
    question: "Can I share my dietary restrictions?",
    answer:
      "Absolutely. Our dinners will feature Italian, Indian, and Chinese cuisine, and we're already planning on offering vegetarian options. Please note any other dietary restrictions for each guest on your RSVP, and we'll make sure they're taken care of.",
  },
  {
    question: "Can I take photos during the ceremonies?",
    answer:
      "Our ceremonies are strictly phone-free. Please keep all phones and cameras turned off and put away for the entire ceremony. You're welcome to take photos at the celebrations that follow. Thank you for honoring this request.",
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
