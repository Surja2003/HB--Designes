"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { site } from "@/content/site";
import {
  check,
  readValues,
  trapField,
  type FieldErrors,
  type FormKind,
  type Values,
} from "@/lib/enquiry";
import { enquiryText, knownChoice } from "@/lib/enquiry-text";
import { allowRequest } from "@/lib/rate-limit";
import { sendEnquiry } from "@/lib/send-enquiry";

export type EnquiryState =
  | { status: "idle" }
  | { status: "invalid"; errors: FieldErrors; values: Values }
  | { status: "failed"; values: Values }
  | { status: "busy"; values: Values }
  | { status: "sent"; name: string; phone: string };

async function submit(kind: FormKind, data: FormData): Promise<EnquiryState> {
  const typed = readValues(kind, data);
  const result = check(kind, typed);

  if (!result.ok) {
    return { status: "invalid", errors: result.errors, values: typed };
  }

  // Without JavaScript, the WhatsApp button arrives here. Nothing is stored.
  if (data.get("via") === "whatsapp") {
    const text = encodeURIComponent(enquiryText(kind, result.values));
    redirect(`${site.whatsapp.href}?text=${text}`);
  }

  if (data.get(trapField) || !knownChoice(kind, result.values)) {
    return { status: "failed", values: typed };
  }

  const from = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!allowRequest(from || "unknown")) {
    return { status: "busy", values: typed };
  }

  return (await sendEnquiry(kind, result.values))
    ? {
        status: "sent",
        name: result.values.name ?? "",
        phone: result.values.phone ?? "",
      }
    : { status: "failed", values: typed };
}

export async function sendContact(
  _previous: EnquiryState,
  data: FormData,
): Promise<EnquiryState> {
  return submit("contact", data);
}

export async function sendBooking(
  _previous: EnquiryState,
  data: FormData,
): Promise<EnquiryState> {
  return submit("booking", data);
}
