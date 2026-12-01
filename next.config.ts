import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // this folder is the project root (a stray lockfile higher up would otherwise confuse the bundler)
  turbopack: { root: process.cwd() },
  images: {
    formats: ["image/avif", "image/webp"],
    // optimised variants of the photographs are kept for a month
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // the photography rooms are served from Cloudinary (see lib/cloudinary.ts)
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
