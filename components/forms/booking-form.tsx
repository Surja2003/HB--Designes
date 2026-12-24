"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { sendBooking } from "@/app/actions/enquiry";
import { ChoiceField, TextAreaField, TextField } from "@/components/ui/fields";
import { StepperField } from "@/components/ui/stepper-field";
import { formatRupees } from "@/content/floor";
import { hoursRange, today } from "@/lib/enquiry";
import { estimateRent } from "@/lib/estimate";
import { Outcome, SendButtons, Trap } from "./form-parts";
import { useEnquiry } from "./use-enquiry";

/**
 * The first date that can be picked. The page is built ahead of time, so this
 * is read in the browser. Otherwise it would be stuck on the day of the build.
 */
function useToday(): string | undefined {
  return useSyncExternalStore(
    () => () => {},
    today,
    () => undefined,
  );
}

type Rate = { id: string; use: string; perShift: number };

/** The estimate and the booking request in one, so nothing is asked twice. */
export function BookingForm({
  rates,
  extraHour,
  shiftHours,
  estimateNote,
  bookingNote,
  phone,
  whatsapp,
}: {
  rates: readonly Rate[];
  extraHour: number;
  shiftHours: number;
  estimateNote: string;
  bookingNote: string;
  phone: { display: string; href: string };
  whatsapp: string;
}) {
  const {
    state,
    dispatch,
    pending,
    errors,
    values,
    formRef,
    resultRef,
    onSubmit,
    openedWhatsApp,
  } = useEnquiry("booking", sendBooking, whatsapp);
  const [use, setUse] = useState(values.use || rates[0]?.id || "");
  const [hours, setHours] = useState(Number(values.hours) || shiftHours);

  const earliest = useToday();

  const rate = rates.find(({ id }) => id === use) ?? rates[0];
  const extra = Math.max(0, hours - shiftHours);
  const total = rate
    ? estimateRent({ perShift: rate.perShift, extraHour, shiftHours, hours })
    : 0;

  const outcome = (
    <Outcome
      state={state}
      openedWhatsApp={openedWhatsApp}
      phone={phone}
      resultRef={resultRef}
    />
  );

  if (state.status === "sent") return outcome;

  return (
    <form
      ref={formRef}
      action={dispatch}
      onSubmit={onSubmit}
      noValidate
      className="relative grid gap-x-14 gap-y-12 nav:grid-cols-2"
    >
      <div className="space-y-6">
        <h3 className="display-3">Work out the cost</h3>
        <ChoiceField
          label="What will you use The Floor for?"
          name="use"
          hint={`Rate for a shift of ${shiftHours} hours`}
          options={rates.map(({ id, use: label, perShift }) => ({
            value: id,
            label,
            note: formatRupees(perShift),
          }))}
          defaultValue={use}
          error={errors.use}
          onValueChange={setUse}
          required
        />
        <StepperField
          label="Hours"
          name="hours"
          hint={`Each hour after ${shiftHours} is ${formatRupees(extraHour)}`}
          min={hoursRange.min}
          max={hoursRange.max}
          defaultValue={hours}
          error={errors.hours}
          onValueChange={setHours}
        />
        <div
          data-surface="ink"
          className="rounded-cut p-6"
          aria-live="polite"
          aria-atomic="true"
        >
          <p className="display-2 tabular-nums">{formatRupees(total)}</p>
          <p className="mt-2">{estimateNote}</p>
          <p className="small mt-3 text-fg-soft">
            {extra > 0
              ? `One shift, plus ${extra} extra ${extra === 1 ? "hour" : "hours"}.`
              : hours < shiftHours
                ? `A shorter booking still pays for the full ${shiftHours}-hour shift.`
                : `One full ${shiftHours}-hour shift.`}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="display-3">Ask for a date</h3>
        <p className="border-l-[6px] border-pencil-yellow pl-4 font-semibold">
          {bookingNote}
        </p>
        <TextField
          label="Your name"
          name="name"
          autoComplete="name"
          defaultValue={values.name}
          error={errors.name}
          required
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          hint="10-digit Indian mobile, with or without +91"
          defaultValue={values.phone}
          error={errors.phone}
          required
        />
        <TextField
          label="Preferred date"
          name="date"
          type="date"
          min={earliest}
          defaultValue={values.date}
          error={errors.date}
          required
        />
        <TextAreaField
          label="Notes"
          name="notes"
          rows={3}
          hint="Start time, number of people, anything we should know"
          defaultValue={values.notes}
          error={errors.notes}
        />
        <Trap />
        {outcome}
        <SendButtons label="Request this booking" pending={pending} />
        <p className="small text-graphite">
          We only use your details to answer this request.{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            Privacy
          </Link>
        </p>
      </div>
    </form>
  );
}
