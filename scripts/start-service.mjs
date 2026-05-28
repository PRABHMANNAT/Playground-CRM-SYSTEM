import { spawn } from "node:child_process";

const isBetaWebService =
  process.env.RAILWAY_SERVICE_NAME === "beta-web" ||
  (Boolean(process.env.VITE_API_URL) && !process.env.DATABASE_URL);

const command = isBetaWebService
  ? ["node", ["apps/beta-web/server.mjs"]]
  : ["node", ["dist/src/server.js"]];

const child = spawn(command[0], command[1], {
  stdio: "inherit",
  shell: process.platform === "win32"
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
