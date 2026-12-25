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

/** Set by the 3D while it runs: makes the picture of the visitor's hoarding. */
let hoardingSaver: (() => Promise<Blob | null>) | null = null;

export function setHoardingSaver(saver: (() => Promise<Blob | null>) | null) {
  hoardingSaver = saver;
}

export async function saveHoardingPicture(): Promise<Blob | null> {
  return hoardingSaver ? hoardingSaver() : null;
}

/**
 * Whether the visitor has just come back, by Back, Forward or a refresh. This
 * file is part of every page, so it hears of it wherever they were.
 */
let cameBack = -Infinity;
if (typeof window !== "undefined") {
  const [arrival] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (arrival && arrival.type !== "navigate") cameBack = performance.now();
  window.addEventListener("popstate", () => {
    cameBack = performance.now();
  });
}

/** True once for each return. Later scrolling is the visitor's own. */
export function hasJustReturned(): boolean {
  const recent = performance.now() - cameBack < 15000;
  cameBack = -Infinity;
  return recent;
}

/** How far the landing has loaded, from 0 to 1, for the registration loader. */
let loaded = 0;
const loadListeners = new Set<() => void>();

export function setLoaded(share: number) {
  const next = Math.max(loaded, Math.min(1, share));
  if (next === loaded) return;
  loaded = next;
  loadListeners.forEach((listener) => listener());
}

export function useLoaded(): number {
  return useSyncExternalStore(
    (listener) => {
      loadListeners.add(listener);
      return () => loadListeners.delete(listener);
    },
    () => loaded,
    () => 0,
  );
}
