import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Aperçus servis derrière un proxy qui réécrit l'hôte : sans cette liste,
      // Next.js rejette les formulaires (contrôle Origin / Host des Server Actions).
      allowedOrigins: [
        "*.arena.site",
        "*.e2b.app",
        "*.e2b.dev",
        "localhost:3000",
        "127.0.0.1:3000",
        ...(process.env.SERVER_ACTIONS_ALLOWED_ORIGINS ?? "")
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean),
      ],
    },
  },};

export default nextConfig;
