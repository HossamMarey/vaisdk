import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CLAUDE.md is the only source of agent instructions; stop `next dev` writing its own.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
