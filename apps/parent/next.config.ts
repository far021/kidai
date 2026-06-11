import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@kidai/ui", "@kidai/db"],
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client"],
  },
};

export default nextConfig;
