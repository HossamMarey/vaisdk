import type { NextConfig } from "next";

import { DEFAULT_LOCALE } from "./config/locales.const";

const nextConfig: NextConfig = {
  // CLAUDE.md is the only source of agent instructions; stop `next dev` writing its own.
  agentRules: false,
  // Temporary, because browsers remember a permanent one, and Phase 5 may choose
  // the language per visitor.
  redirects: async () => [
    { source: "/", destination: `/${DEFAULT_LOCALE}`, permanent: false },
  ],
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
