import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  
  // 1. Abaikan semua error TypeScript saat proses Build (Deploy)
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // 2. Abaikan semua peringatan ESLint saat proses Build (Deploy)
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;