// next.config.ts
import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: false,
  register: true,
  skipWaiting: true,
  customWorkerSrc: "worker",
});

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // Mencegah kehabisan memori saat generasi halaman di Netlify
  experimental: {
    workerThreads: false,
    cpus: 1,
  },

  productionBrowserSourceMaps: false,

  webpack: (config, { isServer }) => {
    if (isServer) {
      config.optimization = {
        ...config.optimization,
        runtimeChunk: false,
        splitChunks: false,
      };
    }
    return config;
  },
};

export default withPWA(nextConfig);