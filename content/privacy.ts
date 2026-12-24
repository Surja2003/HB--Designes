import { site } from "./site";

/**
 * The privacy policy. It describes what this website does and nothing else. If
 * the site starts using analytics, cookies or another service, change it here.
 */
export const privacy = {
  title: "Privacy",
  description:
    "What the HB Designs website collects, why, and how to ask us to delete it.",
  headline: "What we do with your details.",
  intro:
    "The short version: we only get what you type into a form, and we only use it to reply to you.",
  sections: [
    {
      title: "What we collect",
      text: [
        "If you send an enquiry, we receive the name, phone number and message you typed. We also receive your email address if you gave one.",
        "If you ask to book The Floor, we receive your name, phone number, preferred date, hours, what you want to use the studio for, and any notes.",
        "To stop spam, our server briefly notes the internet address each form comes from. It is held in memory for a few minutes and is not added to your enquiry.",
      ],
    },
    {
      title: "What we use it for",
      text: [
        "We use your details to call or write back about your enquiry. We do not sell them, and we do not add you to a mailing list.",
      ],
    },
    {
      title: "Who else handles it",
      text: [
        "Your enquiry reaches us by email. It passes through the company that hosts this website, the service that sends the email (Resend) and our email provider (Google).",
        "If you choose Send on WhatsApp, your enquiry opens in WhatsApp and you decide whether to send it. WhatsApp's own privacy policy applies there.",
        "The map on our contact page comes from Google. It loads only if you ask to see it, and Google's privacy policy applies when it does.",
      ],
    },
    {
      title: "Cookies",
      text: [
        "This website does not set cookies of its own, and it does not use analytics or advertising trackers.",
      ],
    },
    {
      title: "Your choices",
      text: [
        `You can ask us what we hold about you, ask us to correct it, or ask us to delete it. Call ${site.phone.display} or write to ${site.email.display}.`,
      ],
    },
  ],
} as const;
