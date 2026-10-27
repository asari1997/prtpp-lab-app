// next.config.ts
import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

// Deklarasikan variabel isDev terlebih dahulu
const isDev = process.env.NODE_ENV === "development";

const withPWA = withPWAInit({
  dest: "public",
  disable: isDev,
  register: true,
  skipWaiting: true,
  customWorkerSrc: "worker",
});

const nextConfig: NextConfig = {
  // Tambahkan baris ini untuk memberitahu Next.js 16 bahwa kustom Webpack/PWA sengaja digunakan
  turbopack: {},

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