"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Keeps the header at the top. On a phone it slides away while reading down and
 * comes back on the first scroll up, because the bottom bar already takes space.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  // Near the top there is no slide. The header is simply there.
  const [atTop, setAtTop] = useState(true);
  const last = useRef(0);

  useEffect(() => {
    last.current = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      const moved = y - last.current;
      const nearTop = y < 160;
      if (!nearTop && Math.abs(moved) < 8) return;
      setHidden(!nearTop && moved > 0);
      setAtTop(nearTop);
      last.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-surface="paper"
      className={`sticky top-0 z-40 border-b border-rule focus-within:translate-y-0 nav:translate-y-0 ${
        atTop ? "" : "transition-transform duration-300 ease-(--ease-out)"
      } ${hidden ? "-translate-y-full" : ""}`}
    >
      {children}
    </header>
  );
}
