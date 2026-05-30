import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "placehold.co",
      },
      // Pixverse CLI / Pixverse outputs (CDN)
      {
        protocol: "https",
        hostname: "**.pixverse.ai",
      },
    ],
  },
  // Biar preview/dev tidak keblokir saat akses dari origin lain (mis. URL preview).
  allowedDevOrigins: ["localhost:3000", "192.168.64.153:3000", "192.168.64.153"],
};

export default nextConfig;
