import { serviceNames, type ServiceSlug } from "./service-names";
import type { ProjectType } from "./work";

/**
 * The six services. Headlines and lists come from section 9 of the brief. Body
 * copy is written from the brief's facts only. No prices, no timelines.
 */
export type Step = { title: string; text: string };
export type Question = { question: string; answer: string };

export type Service = {
  slug: ServiceSlug;
  name: string;
  href: string;
  /** Name of the colour token in globals.css, without the leading dashes. */
  colour: string;
  headline: string;
  /** One line for the home page and the services overview. */
  promise: string;
  /** For search results. */
  description: string;
  intro: string;
  body: readonly string[];
  makes: readonly string[];
  steps: readonly Step[];
  questions: readonly Question[];
  /** Kinds of project to show as related work. */
  related: readonly ProjectType[];
};

export const services: readonly Service[] = [
  {
    slug: "branding-print",
    name: serviceNames["branding-print"],
    href: "/services/branding-print",
    colour: "service-print",
    headline: "Uniqueness that makes an impact.",
    promise: "The mark, and everything that carries it.",
    description:
      "Logos, visiting cards, brochures, packaging and press ads, designed and printed by HB Designs in Kolkata.",
    intro:
      "We draw the logo, then we make the things people actually hold.",
    body: [
      "A logo rarely works alone. It ends up on a visiting card, a carry bag, a leaflet and the sign above the door. So we design the mark and the things that carry it together, and they look like they belong to one business.",
      "If you are opening your first shop, you may only need a logo and a card. If you run a larger company, you may need packaging, a catalogue or an annual report. Both get the same care: the weight of a line, the fold of a leaflet, the way a colour changes once it is ink on paper.",
    ],
    makes: [
      "Logos",
      "Visiting cards",
      "Stationery",
      "Brochures",
      "Leaflets",
      "Posters",
      "Packaging",
      "Catalogues",
      "Magazines",
      "Annual reports",
      "Press and magazine ads",
      "Illustrations",
    ],
    steps: [
      { title: "Listen", text: "You tell us what you sell, who buys it and where they will see it." },
      { title: "Sketch", text: "We draw first and use the computer second. You see the idea before the polish." },
      { title: "Make", text: "We finish the design and set it up properly for print." },
      { title: "Launch", text: "You get printed pieces, and a logo you can use everywhere." },
    ],
    questions: [
      {
        question: "What do you need from me to start?",
        answer:
          "The name of the business, what it does, and where the design will be used. If you already have a logo or a card, bring it, even if you don't like it.",
      },
      {
        question: "Can you work with the logo I already have?",
        answer:
          "Yes. Send us the best file you have. If there is only a printed copy, bring that and we will look at what can be done.",
      },
      {
        question: "Can I order just one thing?",
        answer:
          "Yes. A single leaflet or a set of cards is a proper job. Tell us what you need and we'll take it from there.",
      },
    ],
    related: ["Logos", "Print"],
  },
  {
    slug: "outdoor-advertising",
    name: serviceNames["outdoor-advertising"],
    href: "/services/outdoor-advertising",
    colour: "service-outdoor",
    headline: "Design transforms how we see the world.",
    promise: "Big enough to read from across the street.",
    description:
      "Hoardings, banners, bus shelters, signboards, mobile vans and mall displays in Kolkata, designed and put up by HB Designs.",
    intro: "We design it, print it and put it up.",
    body: [
      "Nobody stops to read a hoarding. They pass it on a bus, on a scooter or with a bag of shopping in each hand. So outdoor work has one job: say one thing, clearly, to someone who is moving.",
      "We start with where it will stand and how far away people will be. That decides the size of the words, how many there can be, and which colours hold up in sun, rain and street light. Then we design for that spot. It might be a signboard for one shop, a van that takes your message around the city, or a set of hoardings, bus shelters and banners that all speak with one voice.",
    ],
    makes: [
      "Hoardings",
      "Banners",
      "Bus shelters",
      "Signboards",
      "Mobile vans",
      "Mall displays",
    ],
    steps: [
      { title: "Listen", text: "You tell us the message, the area and the people you want to reach." },
      { title: "Sketch", text: "We test the idea small. If it can't be read at stamp size, it won't work on a road." },
      { title: "Make", text: "We prepare the design for the exact size and surface, then print it." },
      { title: "Launch", text: "It goes up, and your message is out on the street." },
    ],
    questions: [
      {
        question: "What do you need from me to start?",
        answer:
          "The one thing you want people to remember, and the part of the city you have in mind. For a signboard, a photo of the shop front and rough measurements help a lot.",
      },
      {
        question: "Which kind of outdoor advertising suits me?",
        answer:
          "It depends on whether people come to you or pass by. A shop often starts with its signboard. A launch may need hoardings, banners or a mobile van. Call us and we'll talk it through.",
      },
      {
        question: "Can you match it to my print ads?",
        answer:
          "Yes. We design both, so the hoarding, the leaflet and the press ad can look like one campaign.",
      },
    ],
    related: ["Outdoor"],
  },
  {
    slug: "media-planning",
    name: serviceNames["media-planning"],
    href: "/services/media-planning",
    colour: "service-media",
    headline: "Simple. Surprising. Heard.",
    promise: "The right message, in the places your customers already look.",
    description:
      "Media planning from HB Designs in Kolkata across print, TV, radio, internet, direct marketing and non-traditional media.",
    intro:
      "If your brand is the personality, advertising is the voice. We help it speak in the right places.",
    body: [
      "A good ad in the wrong place is a quiet ad. Media planning is how we choose where your message goes, so it reaches the people who might buy from you and skips the ones who won't.",
      "We begin with your customer. What do they read, watch and listen to, and when do they pay attention? From there we build a plan across print, TV, radio, internet and direct marketing, and look at less usual ideas when they fit better. Every piece keeps the same personality, so someone who hears you on the radio knows you when they see you in the newspaper.",
    ],
    makes: [
      "Print",
      "TV",
      "Radio",
      "Internet",
      "Direct marketing",
      "Non-traditional media",
    ],
    steps: [
      { title: "Listen", text: "You tell us who your customers are and what you want them to do." },
      { title: "Sketch", text: "We map the media that reach them and show you how the pieces join up." },
      { title: "Make", text: "We create the ads, each one shaped for the place it will run." },
      { title: "Launch", text: "The campaign goes out, in one voice, everywhere you chose." },
    ],
    questions: [
      {
        question: "What do you need from me to start?",
        answer:
          "Who your customers are, what you are promoting, and what you would like to spend. If you have advertised before, tell us what worked and what didn't.",
      },
      {
        question: "Do I have to use every medium?",
        answer:
          "No. Sometimes one well-chosen place is enough. The plan should fit your customers, not a checklist.",
      },
      {
        question: "Do you make the ads as well as the plan?",
        answer:
          "Yes. We are a design agency first, so the plan and the ads are made together.",
      },
    ],
    related: [],
  },
  {
    slug: "event-management",
    name: serviceNames["event-management"],
    href: "/services/event-management",
    colour: "service-events",
    headline: "Imagination, produced properly.",
    promise: "From an idea on paper to a full room.",
    description:
      "Planning, production and staging for cultural, public and corporate events, by HB Designs in Kolkata.",
    intro: "We plan it, build it and stage it.",
    body: [
      "People remember how an event felt. They never see the running order, the cable under the carpet or the banner that had to be rehung. That part is our job.",
      "We plan, produce and stage cultural, public and corporate events. It starts with a conversation about who is coming and what they should go home talking about. Then we work out the stage, the look and the order of things, and turn it all into a plan everyone can follow. Because we are also designers, the invitation, the backdrop and the signs at the gate can all come from the same hand and tell the same story.",
    ],
    makes: [
      "Cultural events",
      "Public events",
      "Corporate events",
      "Event planning",
      "Production",
      "Staging",
    ],
    steps: [
      { title: "Listen", text: "You tell us the occasion, the audience and the feeling you are after." },
      { title: "Sketch", text: "We draw the stage and the space, so you can see the event before it exists." },
      { title: "Make", text: "We produce what the event needs, from the backdrop to the signs." },
      { title: "Launch", text: "The lights come up, and we run the plan." },
    ],
    questions: [
      {
        question: "What do you need from me to start?",
        answer:
          "The kind of event, a rough number of guests, and the date and place if you have them. If you don't, we can start from the idea.",
      },
      {
        question: "What kinds of event do you take on?",
        answer:
          "Cultural, public and corporate events. If you are not sure yours fits, call and describe it.",
      },
      {
        question: "Can you design the printed material too?",
        answer:
          "Yes. Invitations, posters, banners and backdrops are everyday work for us.",
      },
    ],
    related: ["Events"],
  },
  {
    slug: "web-design",
    name: serviceNames["web-design"],
    href: "/services/web-design",
    colour: "service-web",
    headline: "Good design sets the stage for success.",
    promise: "A website that looks like you, and grows when you do.",
    description:
      "Custom, scalable and modular websites designed by HB Designs, an advertising and design agency in Kolkata.",
    intro: "We design websites that people can use without thinking about them.",
    body: [
      "Your website is often the first place someone meets you. They are probably on a phone, probably in a hurry, and want to know three things: what you do, whether you are any good, and how to reach you.",
      "We design each site around those answers. It is custom, so it looks like your business and not like a template. It is modular, which means it is built from parts that can be moved, added or changed. And it is scalable, so you can start with a few pages and add more when you need them. Your logo, print and photographs can all come from us too, so everything matches.",
    ],
    makes: ["Custom websites", "Scalable websites", "Modular websites"],
    steps: [
      { title: "Listen", text: "You tell us who visits and what you want them to do." },
      { title: "Sketch", text: "We draw plain page plans first, so we agree on what goes where." },
      { title: "Make", text: "We design the pages and build them to work on phones and computers." },
      { title: "Launch", text: "The site goes live, ready to grow with you." },
    ],
    questions: [
      {
        question: "What do you need from me to start?",
        answer:
          "Your logo, a list of what you offer, and any photos you like. A few websites you enjoy using, and why, are just as helpful.",
      },
      {
        question: "Can I start small and add to it later?",
        answer:
          "Yes. We design in parts, so new pages and sections fit in without starting again.",
      },
      {
        question: "I don't have good photos. Is that a problem?",
        answer:
          "No. We are photographers too, and we have our own studio, The Floor, in New Alipore.",
      },
    ],
    related: ["Web"],
  },
  {
    slug: "photography",
    name: serviceNames.photography,
    href: "/services/photography",
    colour: "service-photo",
    headline: "A picture can say a thousand words.",
    promise: "Products, people and places, shot on our own floor.",
    description:
      "Product, corporate, brochure, annual report and website photography by HB Designs, with its own studio in New Alipore, Kolkata.",
    intro: "We take pictures that have a job to do.",
    body: [
      "A photograph for a brochure is not the same as a photograph for a website. One has to leave room for words. The other has to load on a phone and still look sharp. We are designers as well as photographers, so we know where each picture is going before we press the button.",
      "We shoot products, companies and the people in them, for brochures, annual reports and websites. We have our own studio, The Floor, in New Alipore: a bright white, air-conditioned space with its own make-up room. When the shoot is over, the pictures can go straight into the design.",
    ],
    makes: [
      "Product photography",
      "Corporate photography",
      "Brochure photography",
      "Annual report photography",
      "Website photography",
    ],
    steps: [
      { title: "Listen", text: "You tell us what the pictures are for and where they will be used." },
      { title: "Sketch", text: "We plan the shots, so nothing is forgotten on the day." },
      { title: "Make", text: "We light it, shoot it and pick the best frames with you." },
      { title: "Launch", text: "The pictures go into your brochure, report or website." },
    ],
    questions: [
      {
        question: "What do you need from me to start?",
        answer:
          "A list of what you want photographed and where the pictures will appear. For products, tell us the sizes and how many there are.",
      },
      {
        question: "Where do you shoot?",
        answer:
          "We have our own studio, The Floor, in New Alipore. If your subject can't come to us, tell us where it is and we'll talk about it.",
      },
      {
        question: "Can I rent the studio and bring my own photographer?",
        answer:
          "Yes. The Floor is for rent by the shift, for photography and for dance and theatre rehearsals.",
      },
    ],
    related: ["Photography"],
  },
];

export function findService(slug: string): Service | undefined {
  return services.find((service) => service.slug === slug);
}
