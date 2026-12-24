"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Every page but the landing settles into place as it arrives. */
export default function Template({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? children : <div className="page-in">{children}</div>;
}
