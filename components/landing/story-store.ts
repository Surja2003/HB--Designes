"use client";

import { useSyncExternalStore } from "react";

/**
 * Lets the header and the bottom bar know about the 3D story. They live in the
 * root layout, far from the landing page.
 */
export type StoryView = {
  /** The story fills the screen, so the bottom bar steps aside. */
  active: boolean;
  /** The picture is behind the header, so the header has no colour of its own. */
  underHeader: boolean;
  /**
   * What the picture behind the header looks like. While it is mixed, because
   * white paper is passing behind it, or busy, because the pencil is, the header
   * needs a colour of its own.
   */
  tone: "dark" | "mixed" | "light" | "busy";
};

const none: StoryView = { active: false, underHeader: false, tone: "dark" };
let current = none;
const listeners = new Set<() => void>();

export function setStoryView(view: StoryView | null) {
  const next = view ?? none;
  if (
    current.active === next.active &&
    current.underHeader === next.underHeader &&
    current.tone === next.tone
  ) {
    return;
  }
  current = next;
  listeners.forEach((listener) => listener());
}

export function storyIsUnderHeader(): boolean {
  return current.underHeader;
}

export function useStoryView(): StoryView {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => none,
  );
}
