// next.config.ts
import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: false, // <-- Ubah ke false agar Service Worker aktif saat pengujian lokal (dev)
  register: true,
  skipWaiting: true,
  customWorkerSrc: "worker", // Membaca file listener push dari folder worker/index.ts
});

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  
  turbopack: {},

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