import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle (deploy/home/workout-logger.sh, frontend/Dockerfile).
  output: "standalone",
};

export default nextConfig;
