import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (and pg) ship native/WASM assets — keep them out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;
