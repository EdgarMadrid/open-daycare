import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.68.51"],
  // Fotos del feed servidas desde Supabase Storage (posts/{post_id}/{pos}.{ext}).
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "jlrbgnxjnijjjdddvjhe.supabase.co",
        pathname: "/storage/v1/object/public/post-photos/**",
      },
    ],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
