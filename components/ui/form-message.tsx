import type { ReactNode } from "react";
import { Icon } from "./icon";

/** The result of sending a form. Announced to screen readers when it appears. */
export function FormMessage({
  kind,
  title,
  children,
}: {
  kind: "sent" | "failed";
  title: string;
  children?: ReactNode;
}) {
  const failed = kind === "failed";
  return (
    <div
      role={failed ? "alert" : "status"}
      className={`flex gap-3.5 rounded-cut border-l-[6px] bg-wood p-5 text-ink ${
        failed ? "border-pencil-red-text" : "border-service-print"
      }`}
    >
      <Icon
        name={failed ? "alert" : "tick"}
        className={`mt-0.5 size-6 ${failed ? "text-pencil-red-text" : "text-service-print"}`}
      />
      <div>
        <p className="font-semibold leading-snug">{title}</p>
        {children ? <div className="mt-1.5">{children}</div> : null}
      </div>
    </div>
  );
}
