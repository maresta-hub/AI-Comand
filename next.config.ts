import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  // Only the two local browser hostnames used for development.
  allowedDevOrigins: ["localhost", "127.0.0.1"],
};
export default config;
