"use client";

import Link from "next/link";
import { sendContact } from "@/app/actions/enquiry";
import {
  CheckboxField,
  SelectField,
  TextAreaField,
  TextField,
} from "@/components/ui/fields";
import { Outcome, SendButtons, Trap } from "./form-parts";
import { useEnquiry } from "./use-enquiry";

export function ContactForm({
  options,
  chosen,
  consent,
  phone,
  whatsapp,
}: {
  options: readonly { value: string; label: string }[];
  /** The service the visitor came from, if any. */
  chosen?: string;
  consent: string;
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
  } = useEnquiry("contact", sendContact, whatsapp);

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
      className="relative space-y-6"
    >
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
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={values.email}
        error={errors.email}
      />
      <SelectField
        label="What do you need?"
        name="service"
        options={options}
        defaultValue={values.service ?? chosen ?? ""}
        error={errors.service}
        required
      />
      <TextAreaField
        label="Message"
        name="message"
        hint="What is it for, and when do you need it?"
        defaultValue={values.message}
        error={errors.message}
        required
      />
      <CheckboxField
        name="consent"
        defaultChecked={values.consent === "on"}
        error={errors.consent}
        required
      >
        {consent}{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          How we use your details
        </Link>
      </CheckboxField>
      <Trap />
      {outcome}
      <SendButtons label="Send enquiry" pending={pending} />
    </form>
  );
}
