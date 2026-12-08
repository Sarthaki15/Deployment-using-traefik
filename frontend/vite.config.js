import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    // Set VITE_BASE_PATH=/employees/ if the app is served from a sub-path
    base: env.VITE_BASE_PATH || "/",
    server: {
      port: 5173,
      // Dev only: where /api is forwarded. Override with DEV_PROXY_TARGET.
      proxy: { "/api": env.DEV_PROXY_TARGET || "http://localhost:8080" },
    },
  };
});
