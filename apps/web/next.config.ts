import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Images are served straight from the R2 custom domain, NEVER through
  // Vercel's image optimizer (Hobby only allows 5K transforms/mo, and egress
  // is free from R2). See docs/descriptive/ops.md.
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
