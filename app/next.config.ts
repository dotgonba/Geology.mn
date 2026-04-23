import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Silence the "multiple lockfiles" warning — anchor the workspace root
  // to this app folder. The user home has a stray lockfile Next was picking.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
