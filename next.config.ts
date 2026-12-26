import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "https",
        hostname: "**.ufs.sh",
      },
    ],
  },
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
  experimental: {
    serverActions: {
      // A resume save can carry a photo (up to PHOTO_MAX_BYTES in lib/photo.ts)
      // as well as the resume. The default is 1 MB. Vercel caps request bodies
      // at 4.5 MB, so keep this below that.
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
