import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Route handlers only; no static export.
  serverExternalPackages: ["bcryptjs"],
};

export default nextConfig;
