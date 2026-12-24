"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { EnquiryState } from "@/app/actions/enquiry";
import {
  check,
  readValues,
  type FieldErrors,
  type FormKind,
  type Values,
} from "@/lib/enquiry";
import { enquiryText } from "@/lib/enquiry-text";

type Action = (
  previous: EnquiryState,
  data: FormData,
) => Promise<EnquiryState>;

/**
 * Everything the two enquiry forms share: checking in the browser, sending to
 * the server, and opening WhatsApp. What the visitor typed is never cleared
 * unless the enquiry was really sent.
 */
export function useEnquiry(kind: FormKind, action: Action, whatsapp: string) {
  const [state, dispatch, pending] = useActionState(action, {
    status: "idle",
  } as EnquiryState);
  const form = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLDivElement>(null);
  // Errors found in the browser replace the server's until the next send.
  const [local, setLocal] = useState<FieldErrors | null>(null);
  const [openedWhatsApp, setOpenedWhatsApp] = useState(false);

  const errors: FieldErrors =
    local ?? (state.status === "invalid" ? state.errors : {});
  const values: Values = "values" in state ? state.values : {};

  // Take the visitor to the answer.
  useEffect(() => {
    if (state.status === "invalid") focusFirstError(form.current);
    else if (state.status !== "idle") result.current?.focus();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Handling it here, not through `action`, stops React emptying the fields.
    event.preventDefault();
    if (pending) return;

    const button = (event.nativeEvent as SubmitEvent).submitter;
    const viaWhatsApp =
      button instanceof HTMLButtonElement && button.value === "whatsapp";
    const data = new FormData(event.currentTarget);
    const checked = check(kind, readValues(kind, data));
    setOpenedWhatsApp(false);

    if (!checked.ok) {
      setLocal(checked.errors);
      requestAnimationFrame(() => focusFirstError(form.current));
      return;
    }

    if (viaWhatsApp) {
      setLocal({});
      const text = encodeURIComponent(enquiryText(kind, checked.values));
      const url = `${whatsapp}?text=${text}`;
      const opened = window.open(url, "_blank");
      if (opened) {
        opened.opener = null;
        setOpenedWhatsApp(true);
      } else {
        // The browser blocked the new tab. This address is outside the site.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = url;
      }
      return;
    }

    setLocal(null);
    startTransition(() => dispatch(data));
  }

  return {
    state,
    dispatch,
    pending,
    errors,
    values,
    formRef: form,
    resultRef: result,
    onSubmit,
    openedWhatsApp,
  };
}

function focusFirstError(form: HTMLFormElement | null) {
  form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus();
}
