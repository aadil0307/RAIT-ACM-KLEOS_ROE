import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['sql.js', 'pdf-parse']
};

export default nextConfig;
