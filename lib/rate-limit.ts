import "server-only";

const windowMs = 10 * 60 * 1000;
const limit = 5;
const seen = new Map<string, number[]>();

/**
 * Allows a few enquiries from one address in ten minutes. This lives in memory,
 * so each running copy of the site counts separately. It stops simple floods.
 * For more, add a rule in the host's firewall.
 */
export function allowRequest(key: string, now = Date.now()): boolean {
  for (const [other, times] of seen) {
    if (times.every((time) => now - time > windowMs)) seen.delete(other);
  }
  const recent = (seen.get(key) ?? []).filter((time) => now - time <= windowMs);
  if (recent.length >= limit) return false;
  seen.set(key, [...recent, now]);
  return true;
}
