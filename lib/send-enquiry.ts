import "server-only";
import { Resend } from "resend";
import { site } from "@/content/site";
import type { FormKind, Values } from "./enquiry";
import { enquiryLines } from "./enquiry-text";

/**
 * Emails an enquiry to HB Designs. Returns false if it was not accepted for
 * delivery, for any reason, so the page never claims a message was sent when it
 * was not.
 */
export async function sendEnquiry(
  kind: FormKind,
  values: Values,
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ENQUIRY_FROM;

  if (!key || !from) {
    console.error(
      "Enquiry not sent: set RESEND_API_KEY and ENQUIRY_FROM. See .env.example.",
    );
    return false;
  }

  const subject =
    kind === "contact"
      ? `Website enquiry from ${values.name}`
      : `The Floor booking request from ${values.name}`;

  try {
    const { error } = await new Resend(key).emails.send({
      from,
      to: process.env.ENQUIRY_TO || site.email.display,
      subject: subject.replace(/\s+/g, " "),
      text: enquiryLines(kind, values)
        .map(([label, value]) => `${label}: ${value}`)
        .join("\n"),
      ...(values.email ? { replyTo: values.email } : {}),
    });
    // Log the reason, never the visitor's details.
    if (error) console.error("Enquiry not sent:", error.name, error.message);
    return !error;
  } catch (cause) {
    console.error(
      "Enquiry not sent:",
      cause instanceof Error ? cause.message : "unknown error",
    );
    return false;
  }
}
