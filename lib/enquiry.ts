import * as z from "zod/mini";

/**
 * The rules for both forms. The browser and the server run the same schemas, so
 * they always agree. zod/mini is zod with a much smaller download.
 */

const text = (max: number, tooLong: string) =>
  z.string().check(z.trim(), z.maxLength(max, tooLong));

const name = z
  .string()
  .check(
    z.trim(),
    z.minLength(1, "Please tell us your name."),
    z.maxLength(80, "Please use a shorter name."),
  );

/** Takes 90000 00000, +91 90000-00000 or 090000 00000. Keeps the 10 digits. */
const phone = z.string().check(
  z.overwrite((value) =>
    value.replace(/[\s().-]/g, "").replace(/^(?:\+?91|0)(?=\d{10}$)/, ""),
  ),
  z.minLength(1, "Please give us a phone number, so we can call you back."),
  z.regex(
    /^[6-9]\d{9}$/,
    "Please check the number. We need a 10-digit Indian mobile.",
  ),
);

export const contactSchema = z.object({
  name,
  phone,
  email: z
    .string()
    .check(
      z.trim(),
      z.maxLength(120, "Please use a shorter email address."),
      z.refine(
        (value) => value === "" || z.safeParse(z.email(), value).success,
        "Please check the email address, or leave it empty.",
      ),
    ),
  service: z
    .string()
    .check(z.minLength(1, "Please choose one, so the right person calls you."), z.maxLength(60)),
  message: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, "Please write a line or two about the job."),
      z.maxLength(2000, "Please keep this under 2,000 characters."),
    ),
  consent: z.literal("on", "Please tick this box, so we can call you back."),
});

/** Today in Kolkata, as 2026-12-31. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
}

export const hoursRange = { min: 1, max: 24 } as const;

export const bookingSchema = z.object({
  name,
  phone,
  use: z
    .string()
    .check(z.minLength(1, "Please choose what you will use The Floor for."), z.maxLength(60)),
  date: z.string().check(
    z.regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a date."),
    z.refine((value) => value >= today(), "Please choose a date from today on."),
  ),
  hours: z.string().check(
    z.refine((value) => {
      const hours = Number(value);
      return (
        Number.isInteger(hours) &&
        hours >= hoursRange.min &&
        hours <= hoursRange.max
      );
    }, `Please choose between ${hoursRange.min} and ${hoursRange.max} hours.`),
  ),
  notes: text(1000, "Please keep this under 1,000 characters."),
});

export type ContactEnquiry = z.infer<typeof contactSchema>;
export type BookingEnquiry = z.infer<typeof bookingSchema>;

export const forms = { contact: contactSchema, booking: bookingSchema } as const;
export type FormKind = keyof typeof forms;

export type FieldErrors = Record<string, string>;
export type Values = Record<string, string>;

/** The visible fields of a form, as plain text. */
export function readValues(kind: FormKind, data: FormData): Values {
  return Object.fromEntries(
    Object.keys(forms[kind].shape).map((key) => {
      const value = data.get(key);
      return [key, typeof value === "string" ? value : ""];
    }),
  );
}

type Checked =
  | { ok: true; values: Values }
  | { ok: false; errors: FieldErrors };

export function check(kind: FormKind, values: Values): Checked {
  const result = z.safeParse(forms[kind] as z.ZodMiniType<Values>, values);
  if (result.success) return { ok: true, values: result.data };

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0]);
    errors[key] ??= issue.message;
  }
  return { ok: false, errors };
}

/** A hidden field that people never see. Only spam robots fill it in. */
export const trapField = "website";
