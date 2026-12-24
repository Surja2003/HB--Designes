import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The badge would sit on top of the Call button. Errors still show.
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
