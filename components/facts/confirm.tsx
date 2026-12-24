import type { ReactNode } from "react";
import { isVisible, showUnconfirmed, type Fact } from "@/lib/facts";

/** Marks a fact the client has not confirmed. Never part of a production page. */
export function ConfirmBadge() {
  if (!showUnconfirmed) return null;
  return (
    <span className="ml-2 inline-block rounded-cut bg-pencil-yellow px-1.5 align-middle font-body text-[0.8125rem] font-semibold leading-5 tracking-normal text-ink">
      confirm
    </span>
  );
}

/**
 * Shows a fact, with a badge if it is unconfirmed. Renders nothing at all in
 * production when unconfirmed, so put any wrapper or label inside `children`.
 */
export function FactValue<T>({
  fact,
  children,
}: {
  fact: Fact<T>;
  children: (value: T, badge: ReactNode) => ReactNode;
}) {
  if (!isVisible(fact)) return null;
  return children(fact.value, fact.confirmed ? null : <ConfirmBadge />);
}
