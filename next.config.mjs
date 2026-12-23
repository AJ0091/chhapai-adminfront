/** @type {import('next').NextConfig} */
const API_URL = process.env.API_URL || "http://localhost:5000";

const nextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Job files (designs) are uploaded through the /api rewrite; the default 10MB cut them short.
    // Keep this a little above the API's UPLOAD_MAX_FILE_MB (100MB) so the API's own limit decides.
    proxyClientMaxBodySize: "110mb",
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
  // The browser talks to /api on this same origin, so the auth cookie stays first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
