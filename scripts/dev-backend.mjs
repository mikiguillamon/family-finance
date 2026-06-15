import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const backendDir = path.join(repoRoot, "src/backend");
const distDir = path.join(backendDir, "dist");

let server = null;
let lastRestartAt = 0;

function stopServer() {
  if (server && !server.killed) {
    server.kill("SIGTERM");
  }
  server = null;
}

function startServer() {
  stopServer();
  server = spawn("node", [path.join(repoRoot, "scripts/start-backend.mjs")], {
    stdio: "inherit",
    env: process.env
  });
}

function maybeRestartServer() {
  if (!existsSync(distDir)) {
    return;
  }

  const modifiedAt = statSync(distDir).mtimeMs;
  if (modifiedAt <= lastRestartAt) {
    return;
  }

  lastRestartAt = modifiedAt;
  startServer();
}

const compiler = spawn(
  path.join(repoRoot, "node_modules/.bin/tsc"),
  ["--project", "tsconfig.json", "--watch", "--preserveWatchOutput"],
  {
    cwd: backendDir,
    stdio: "inherit",
    env: process.env
  }
);

const interval = setInterval(maybeRestartServer, 1000);

function shutdown(exitCode = 0) {
  clearInterval(interval);
  stopServer();
  if (!compiler.killed) {
    compiler.kill("SIGTERM");
  }
  process.exit(exitCode);
}

compiler.on("exit", (code) => {
  if (code && code !== 0) {
    shutdown(code);
  }
});

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
