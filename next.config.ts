import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
  experimental: {
    // Logo de l'entreprise (2 Mo max). Les photos de projets seront envoyées directement au stockage.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
