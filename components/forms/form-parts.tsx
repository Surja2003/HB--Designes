import type { RefObject } from "react";
import type { EnquiryState } from "@/app/actions/enquiry";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { trapField } from "@/lib/enquiry";

/** Hidden from people and from screen readers. Robots fill it in. */
export function Trap() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Leave this empty
        <input type="text" name={trapField} tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function SendButtons({
  label,
  pending,
}: {
  label: string;
  pending: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <Button type="submit" name="via" value="email" busy={pending}>
        {pending ? "Sending…" : label}
      </Button>
      <Button
        type="submit"
        name="via"
        value="whatsapp"
        look="secondary"
        icon="whatsapp"
      >
        Send on WhatsApp
      </Button>
    </div>
  );
}

/** What happened after the visitor pressed a button. */
export function Outcome({
  state,
  openedWhatsApp,
  phone,
  resultRef,
}: {
  state: EnquiryState;
  openedWhatsApp: boolean;
  phone: { display: string; href: string };
  resultRef: RefObject<HTMLDivElement | null>;
}) {
  const call = (
    <a href={phone.href} className="font-semibold underline">
      {phone.display}
    </a>
  );

  return (
    <div ref={resultRef} tabIndex={-1} className="outline-none empty:hidden">
      {openedWhatsApp ? (
        <FormMessage kind="note" title="Your enquiry is written in WhatsApp.">
          Press send there and it will reach us. If WhatsApp did not open, call{" "}
          {call}.
        </FormMessage>
      ) : state.status === "sent" ? (
        <FormMessage
          kind="sent"
          title={`Thanks, ${state.name}. We have your message and will call you on ${state.phone}.`}
        />
      ) : state.status === "failed" ? (
        <FormMessage kind="failed" title="Your message did not go through.">
          Everything you typed is still here. Try again, use WhatsApp, or call{" "}
          {call}.
        </FormMessage>
      ) : state.status === "busy" ? (
        <FormMessage kind="failed" title="That is a lot of messages at once.">
          Everything you typed is still here. Please wait ten minutes, or call{" "}
          {call} now.
        </FormMessage>
      ) : null}
    </div>
  );
}
