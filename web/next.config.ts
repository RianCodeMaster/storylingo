import type { NextConfig } from "next";

// Locally the app reaches Supabase (port 54321) through /sb on its own origin, so the same URL also works from a
// phone on the home network. Online NEXT_PUBLIC_SUPABASE_URL is set and the app talks to Supabase directly
// (lib/supabase.ts); the rewrite then stays unused.
const SUPABASE_LOCAL = process.env.SUPABASE_LOCAL_URL ?? "http://127.0.0.1:54321";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Phones on the home network open the dev server by IP address.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  // Story pictures are 1.5 MB drawings in Supabase Storage; the front page shows them small (next/image).
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/assets/**" }],
    localPatterns: [{ pathname: "/**" }],
    // Few sizes: every size of every picture is made (and counted by Vercel) separately.
    deviceSizes: [640, 828, 1200],
    imageSizes: [128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  rewrites() {
    return [{ source: "/sb/:path*", destination: `${SUPABASE_LOCAL}/:path*` }];
  },
};

export default nextConfig;
