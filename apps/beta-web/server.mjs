import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = fileURLToPath(new URL("./dist", import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? "0.0.0.0";

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".map", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
]);

function resolveAsset(url) {
  const pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const normalized = normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  const candidate = join(rootDir, normalized);

  if (existsSync(candidate) && statSync(candidate).isFile()) {
    return candidate;
  }

  return join(rootDir, "index.html");
}

createServer((request, response) => {
  const assetPath = resolveAsset(request.url ?? "/");
  const contentType = contentTypes.get(extname(assetPath)) ?? "application/octet-stream";

  response.writeHead(200, {
    "Cache-Control": assetPath.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable",
    "Content-Type": contentType,
  });

  createReadStream(assetPath).pipe(response);
}).listen(port, host, () => {
  console.log(`Beta web serving ${rootDir} on ${host}:${port}`);
});
