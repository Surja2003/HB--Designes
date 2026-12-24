import { useId, type ComponentProps, type ReactNode } from "react";
import { Icon } from "./icon";

type FieldText = {
  label: string;
  /** Help shown under the label, before the visitor types. */
  hint?: string;
  /** What is wrong and how to fix it. Turns on the error state. */
  error?: string;
};

function describedBy(id: string, { hint, error }: Partial<FieldText>) {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="small mt-2 flex items-start gap-1.5 font-semibold text-pencil-red-text"
    >
      <Icon name="alert" className="mt-px size-5" />
      <span>{children}</span>
    </p>
  );
}

function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  children,
}: FieldText & { id: string; required?: boolean; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-semibold leading-snug">
        {label}
        {required ? null : (
          <span className="font-normal text-graphite"> (optional)</span>
        )}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="small -mt-1 mb-2 text-graphite">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  );
}

/** Name, phone, email and date. Set `type`, `inputMode` and `autoComplete`. */
export function TextField({
  label,
  hint,
  error,
  ...input
}: FieldText & Omit<ComponentProps<"input">, "id" | "className">) {
  const id = useId();
  return (
    <FieldShell {...{ id, label, hint, error }} required={input.required}>
      <input
        id={id}
        className="control"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error })}
        {...input}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  rows = 5,
  ...input
}: FieldText & Omit<ComponentProps<"textarea">, "id" | "className">) {
  const id = useId();
  return (
    <FieldShell {...{ id, label, hint, error }} required={input.required}>
      <textarea
        id={id}
        rows={rows}
        className="control resize-y"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { hint, error })}
        {...input}
      />
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  options,
  placeholder = "Choose one",
  ...input
}: FieldText & {
  options: readonly { value: string; label: string }[];
  placeholder?: string;
} & Omit<ComponentProps<"select">, "id" | "className" | "children">) {
  const id = useId();
  const controlled = input.value !== undefined;
  return (
    <FieldShell {...{ id, label, hint, error }} required={input.required}>
      <div className="relative">
        <select
          id={id}
          className="control appearance-none pr-12"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, { hint, error })}
          {...(controlled ? {} : { defaultValue: "" })}
          {...input}
        >
          <option value="" disabled={input.required}>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon
          name="chevron"
          className="pointer-events-none absolute right-3.5 top-1/2 size-5 -translate-y-1/2 text-ink"
        />
      </div>
    </FieldShell>
  );
}

/** One choice from a short list, each with an optional note such as a price. */
export function ChoiceField({
  label,
  hint,
  error,
  name,
  options,
  defaultValue,
  required,
  onValueChange,
}: FieldText & {
  name: string;
  options: readonly { value: string; label: string; note?: string }[];
  defaultValue?: string;
  required?: boolean;
  onValueChange?: (value: string) => void;
}) {
  const id = useId();
  return (
    <fieldset aria-describedby={describedBy(id, { hint, error })}>
      <legend className="mb-2 font-semibold leading-snug">{label}</legend>
      {hint ? (
        <p id={`${id}-hint`} className="small -mt-1 mb-2 text-graphite">
          {hint}
        </p>
      ) : null}
      <div
        className={`divide-y divide-rule rounded-cut bg-white ${
          error
            ? "border-[2.5px] border-pencil-red-text"
            : "border-[1.5px] border-graphite"
        }`}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-13 cursor-pointer items-center gap-3 px-3.5 py-3 leading-snug has-checked:bg-wood"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
              required={required}
              data-invalid={error ? true : undefined}
              onChange={
                onValueChange
                  ? (event) => onValueChange(event.target.value)
                  : undefined
              }
              className="tick"
            />
            <span className="flex-1">{option.label}</span>
            {option.note ? (
              <span className="font-semibold tabular-nums">{option.note}</span>
            ) : null}
          </label>
        ))}
      </div>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </fieldset>
  );
}

export function CheckboxField({
  children,
  error,
  ...input
}: { children: ReactNode; error?: string } & Omit<
  ComponentProps<"input">,
  "id" | "className" | "type" | "children"
>) {
  const id = useId();
  return (
    <div>
      <label
        htmlFor={id}
        className="flex min-h-11 items-start gap-3 py-1.5 leading-snug"
      >
        <input
          id={id}
          type="checkbox"
          className="tick"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, { error })}
          {...input}
        />
        <span>{children}</span>
      </label>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  );
}
