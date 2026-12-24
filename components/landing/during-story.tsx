"use client";

import type { ReactNode } from "react";
import { useStoryView } from "./story-store";

export function HideDuringStory({ children }: { children: ReactNode }) {
  return useStoryView().active ? null : children;
}

export function OnlyDuringStory({ children }: { children: ReactNode }) {
  return useStoryView().active ? children : null;
}
