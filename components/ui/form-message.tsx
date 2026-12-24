import type { ReactNode } from "react";
import { Icon } from "./icon";

const looks = {
  sent: { icon: "tick", border: "border-service-print", text: "text-service-print" },
  failed: {
    icon: "alert",
    border: "border-pencil-red-text",
    text: "text-pencil-red-text",
  },
  note: { icon: "whatsapp", border: "border-ink", text: "text-ink" },
} as const;

/** The result of using a form. Announced to screen readers when it appears. */
export function FormMessage({
  kind,
  title,
  children,
}: {
  kind: keyof typeof looks;
  title: string;
  children?: ReactNode;
}) {
  const look = looks[kind];
  return (
    <div
      role={kind === "failed" ? "alert" : "status"}
      className={`flex gap-3.5 rounded-cut border-l-[6px] bg-wood p-5 text-ink ${look.border}`}
    >
      <Icon name={look.icon} className={`mt-0.5 size-6 ${look.text}`} />
      <div className="min-w-0">
        <p className="font-semibold leading-snug wrap-anywhere">{title}</p>
        {children ? <div className="mt-1.5">{children}</div> : null}
      </div>
    </div>
  );
}
