/**
 * An uncertain fact. Anything the client has not confirmed is written as
 * `{ value, confirmed: false }` in /content.
 *
 * In development it renders with a "confirm" badge.
 * In production it does not render at all, and the layout closes up around it.
 */
export type Fact<T> = {
  value: T;
  confirmed: boolean;
};

/** True only in development. Production builds never show unconfirmed facts. */
export const showUnconfirmed = process.env.NODE_ENV !== "production";

export function isVisible<T>(fact: Fact<T>): boolean {
  return fact.confirmed || showUnconfirmed;
}

/** Keep only the facts this build is allowed to show. */
export function visibleFacts<T>(facts: readonly Fact<T>[]): Fact<T>[] {
  return facts.filter(isVisible);
}

/**
 * Client projects. A grey card in place of a project helps nobody, so these
 * show only once confirmed, in development too. CONFIRM.md lists what is open.
 */
export function confirmedFacts<T>(facts: readonly Fact<T>[]): Fact<T>[] {
  return facts.filter((fact) => fact.confirmed);
}

export function unconfirmed<T>(value: T): Fact<T> {
  return { value, confirmed: false };
}
