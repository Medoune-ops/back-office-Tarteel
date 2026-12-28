import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Route handlers only; no static export.
  serverExternalPackages: ["argon2"],
};

export default nextConfig;
