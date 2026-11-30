import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Keep PDF fonts, character maps and image decoders local; previews never use a CDN.
function pdfAssets(): Plugin {
  const files = new Map<string, string>();
  for (const directory of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
    const root = new URL(`./node_modules/pdfjs-dist/${directory}/`, import.meta.url);
    for (const name of readdirSync(root)) files.set(`/pdfjs/${directory}/${name}`, fileURLToPath(new URL(name, root)));
  }
  return { name: 'private-memory-pdf-assets',
    configureServer(server) { server.middlewares.use((request, response, next) => {
      const key = request.url?.split('?')[0] ?? ''; const file = files.get(key);
      if (!file) return next();
      response.setHeader('Content-Type', key.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
      response.end(readFileSync(file));
    }); },
    generateBundle() { for (const [key, file] of files) this.emitFile({ type: 'asset', fileName: key.slice(1), source: readFileSync(file) }); },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), pdfAssets()],
  publicDir: process.env.PLAYGROUND_VERCEL_PUBLIC_DIR ?? "public",
  server: {
    // Avoid native watcher crashes when Windows temporarily locks copied assets.
    watch: { ignored: ["**/.taste-skill/**"], usePolling: process.platform === "win32", interval: 300 },
    proxy: { "/v1": { target: process.env.PLAYGROUND_API_ORIGIN ?? loadEnv(mode, process.cwd(), "PLAYGROUND_").PLAYGROUND_API_ORIGIN ?? "http://127.0.0.1:3000", changeOrigin: true } }
  }
}));
