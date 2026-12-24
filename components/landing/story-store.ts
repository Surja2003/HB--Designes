"use client";

import { useSyncExternalStore } from "react";

/**
 * Lets the header and the bottom bar know that the 3D story is on screen. They
 * live in the root layout, far from the landing page.
 */
type StoryOnScreen = { active: boolean };

let current: StoryOnScreen = { active: false };
const listeners = new Set<() => void>();
const onServer: StoryOnScreen = { active: false };

export function setStoryActive(active: boolean) {
  if (current.active === active) return;
  current = { active };
  listeners.forEach((listener) => listener());
}

export function useStoryActive(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => onServer,
  ).active;
}
