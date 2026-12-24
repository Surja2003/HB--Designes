"use client";

import { useId, useState } from "react";
import { FieldError } from "./fields";
import { Icon } from "./icon";

const buttonLook =
  "grid w-13 flex-none place-items-center text-ink hover:bg-wood disabled:cursor-not-allowed disabled:text-graphite disabled:opacity-50";

/** A whole number with minus and plus buttons. Used for studio hours. */
export function StepperField({
  label,
  hint,
  error,
  name,
  min,
  max,
  defaultValue = min,
}: {
  label: string;
  hint?: string;
  error?: string;
  name: string;
  min: number;
  max: number;
  defaultValue?: number;
}) {
  const id = useId();
  // Kept as text so the field can be empty while someone is typing.
  const [text, setText] = useState(String(defaultValue));
  const value = Number.parseInt(text, 10);
  const current = Number.isNaN(value) ? min : value;
  const clamp = (n: number) => String(Math.min(max, Math.max(min, n)));

  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold leading-snug">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="small -mt-1 mb-2 text-graphite">
          {hint}
        </p>
      ) : null}
      <div className="flex min-h-13 max-w-56 divide-x divide-rule rounded-cut border-[1.5px] border-graphite bg-white">
        <button
          type="button"
          aria-label={`Fewer: ${label.toLowerCase()}`}
          disabled={current <= min}
          onClick={() => setText(clamp(current - 1))}
          className={buttonLook}
        >
          <Icon name="minus" />
        </button>
        <input
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [hint && `${id}-hint`, error && `${id}-error`]
              .filter(Boolean)
              .join(" ") || undefined
          }
          onChange={(event) => setText(event.target.value.replace(/\D/g, ""))}
          onBlur={() => setText(clamp(current))}
          className="w-full min-w-0 text-center text-lg font-semibold tabular-nums text-ink"
        />
        <button
          type="button"
          aria-label={`More: ${label.toLowerCase()}`}
          disabled={current >= max}
          onClick={() => setText(clamp(current + 1))}
          className={buttonLook}
        >
          <Icon name="plus" />
        </button>
      </div>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  );
}
