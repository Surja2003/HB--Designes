import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function config(phase: string): NextConfig {
  const development = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    poweredByHeader: false,
    // The badge would sit on top of the Call button. Errors still show.
    devIndicators: false,
    // Pages named page.dev.tsx are for the team. A build never includes them.
    pageExtensions: development ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
    turbopack: {
      root: import.meta.dirname,
      // n8ao carries a large noise picture. We make the same thing in code.
      resolveAlias: { "./BlueNoise.js": "./components/three/ao-noise.ts" },
    },
  };
}
