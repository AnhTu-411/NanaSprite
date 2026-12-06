import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nanasprite/shared"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
