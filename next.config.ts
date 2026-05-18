import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
});

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  
  turbopack: {},

  // =========================================================================
  // PERBAIKAN UTAMA: Paksa Semua Kode Server/Proxy Menjadi Satu File Tunggal
  // =========================================================================
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.optimization = {
        ...config.optimization,
        runtimeChunk: false, // Menghilangkan webpack-runtime.js
        splitChunks: false,  // 🔥 BARIS BARU: Menghilangkan pecahan file chunk kecil di server
      };
    }
    return config;
  },
  // =========================================================================
};

export default withPWA(nextConfig);