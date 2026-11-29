import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  publicDir: process.env.PLAYGROUND_VERCEL_PUBLIC_DIR ?? "public",
  server: {
    // Avoid native watcher crashes when Windows temporarily locks copied assets.
    watch: { ignored: ["**/.taste-skill/**"], usePolling: process.platform === "win32", interval: 300 },
    proxy: { "/v1": { target: process.env.PLAYGROUND_API_ORIGIN ?? loadEnv(mode, process.cwd(), "PLAYGROUND_").PLAYGROUND_API_ORIGIN ?? "http://127.0.0.1:3000", changeOrigin: true } }
  }
}));
