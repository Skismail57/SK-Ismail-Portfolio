import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // `next build` writes a plain folder of files to ./out. Nothing new has to run
  // in production: the existing Express server ("Admin Panel/server.js") keeps
  // serving the site, it just serves ./out instead of the repo root.
  output: 'export',

  // next/image's optimizer needs a Node server, which `output: 'export'` does not
  // have. The markup ships its own <picture>/srcset with the pre-generated
  // -640.webp / -1280.webp variants (scripts/optimize-images.mjs), so images are
  // left exactly as they are.
  images: { unoptimized: true },

  reactStrictMode: true,

  // Next 16 writes an AGENTS.md into the project root otherwise; the repo keeps
  // its own README and should not gain generated files.
  agentRules: false,
};

export default nextConfig;
