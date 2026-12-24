import { floor, formatRupees } from "@/content/floor";
import { serviceNames } from "@/content/service-names";
import type { FormKind, Values } from "./enquiry";
import { estimateRent } from "./estimate";

export const serviceOptions = [
  ...Object.entries(serviceNames).map(([value, label]) => ({
    value,
    label: label as string,
  })),
  { value: "the-floor", label: `${floor.name}, studio for rent` },
  { value: "other", label: "Something else" },
];

function readableDate(date: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** True when the choice is one we offer. Guards against edited forms. */
export function knownChoice(kind: FormKind, values: Values): boolean {
  return kind === "contact"
    ? serviceOptions.some(({ value }) => value === values.service)
    : floor.rates.some(({ id }) => id === values.use);
}

/** The enquiry as labelled lines, for the email and for WhatsApp. */
export function enquiryLines(
  kind: FormKind,
  values: Values,
): [label: string, value: string][] {
  if (kind === "contact") {
    const service = serviceOptions.find(({ value }) => value === values.service);
    return [
      ["Name", values.name ?? ""],
      ["Phone", values.phone ?? ""],
      ...(values.email ? [["Email", values.email] as [string, string]] : []),
      ["Needs", service?.label ?? ""],
      ["Message", values.message ?? ""],
    ];
  }

  const rate = floor.rates.find(({ id }) => id === values.use);
  const hours = Number(values.hours);
  return [
    ["Name", values.name ?? ""],
    ["Phone", values.phone ?? ""],
    ["Use", rate?.use ?? ""],
    ["Preferred date", readableDate(values.date ?? "")],
    ["Hours", String(hours)],
    [
      "Estimate shown",
      rate
        ? formatRupees(
            estimateRent({ ...floor, perShift: rate.perShift, hours }),
          )
        : "",
    ],
    ...(values.notes ? [["Notes", values.notes] as [string, string]] : []),
  ];
}

export function enquiryText(kind: FormKind, values: Values): string {
  const opening =
    kind === "contact"
      ? "Hello HB Designs, I have an enquiry."
      : "Hello HB Designs, I would like to book The Floor.";
  const lines = enquiryLines(kind, values).map(
    ([label, value]) => `${label}: ${value}`,
  );
  return [opening, "", ...lines].join("\n");
}
