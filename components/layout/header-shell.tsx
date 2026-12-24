"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { storyIsRunning, useStoryView } from "@/components/landing/story-store";
import { darkOpeningId } from "@/lib/dark-opening";

/** Pages that begin dark, so the first paint is already right. */
const darkPages = ["/"];

/**
 * Keeps the header at the top. On a phone it slides away while reading down and
 * comes back on the first scroll up, because the bottom bar already takes space.
 * Over a dark opening it is dark too, and it turns to paper once past it.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const startsDark = darkPages.includes(usePathname());
  const story = useStoryView();
  const [hidden, setHidden] = useState(false);
  // Near the top there is no slide. The header is simply there.
  const [atTop, setAtTop] = useState(true);
  const [pastOpening, setPastOpening] = useState(false);
  const header = useRef<HTMLElement>(null);
  const last = useRef(0);

  useEffect(() => {
    last.current = window.scrollY;

    const checkOpening = () => {
      // The story says for itself what is behind the header.
      if (storyIsRunning()) return;
      const opening = document.getElementById(darkOpeningId);
      const height = header.current?.offsetHeight ?? 0;
      setPastOpening(
        opening !== null && opening.getBoundingClientRect().bottom < height,
      );
    };

    const onScroll = () => {
      checkOpening();
      const y = Math.max(0, window.scrollY);
      const moved = y - last.current;
      const nearTop = y < 160;
      if (!nearTop && Math.abs(moved) < 8) return;
      setHidden(!nearTop && moved > 0);
      setAtTop(nearTop);
      last.current = y;
    };

    // The page may open part of the way down, after Back or a reload.
    const frame = requestAnimationFrame(checkOpening);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [startsDark]);

  const clear = story.running && (story.tone === "dark" || story.tone === "light");
  const dark = story.running
    ? story.tone === "dark" || story.tone === "mixed"
    : startsDark && !pastOpening;

  return (
    <header
      ref={header}
      data-surface={dark ? "slate" : "paper"}
      className={`sticky top-0 z-40 border-b focus-within:translate-y-0 nav:translate-y-0 ${
        dark || clear ? "border-transparent" : "border-rule"
      } ${
        // Over the 3D story there is only the picture behind the words.
        clear ? `header-veil ${story.tone === "dark" ? "header-veil-dark" : ""}` : ""
      } ${
        atTop ? "" : "transition-transform duration-300 ease-(--ease-out)"
      } ${
        // During the story it stays, because it holds the only Call button.
        hidden && (!story.running || story.tone === "past") ? "-translate-y-full" : ""
      }`}
    >
      {children}
    </header>
  );
}
