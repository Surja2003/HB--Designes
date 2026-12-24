"use client";

import type { ReactNode } from "react";
import { useStoryActive } from "./story-store";

export function HideDuringStory({ children }: { children: ReactNode }) {
  return useStoryActive() ? null : children;
}

export function OnlyDuringStory({ children }: { children: ReactNode }) {
  return useStoryActive() ? children : null;
}
