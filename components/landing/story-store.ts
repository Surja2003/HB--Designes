"use client";

import { useSyncExternalStore } from "react";

/**
 * Lets the header and the bottom bar know about the 3D story. They live in the
 * root layout, far from the landing page.
 */
export type StoryView = {
  /** The story fills the screen, so the bottom bar steps aside. */
  active: boolean;
  /** The 3D is running, so the header takes its colours from here. */
  running: boolean;
  /**
   * What is behind the header. Over a dark or light picture it has no colour of
   * its own. It needs one while white paper passes behind it (mixed), while the
   * pencil does (busy), and as soon as the page starts to move on (past).
   */
  tone: "dark" | "mixed" | "light" | "busy" | "past";
};

const none: StoryView = { active: false, running: false, tone: "dark" };
let current = none;
const listeners = new Set<() => void>();

export function setStoryView(view: StoryView | null) {
  const next = view ?? none;
  if (
    current.active === next.active &&
    current.running === next.running &&
    current.tone === next.tone
  ) {
    return;
  }
  current = next;
  listeners.forEach((listener) => listener());
}

export function storyIsRunning(): boolean {
  return current.running;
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
