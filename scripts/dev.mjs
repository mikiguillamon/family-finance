import { spawn } from "node:child_process";

const children = [];

function start(name, args) {
  const child = spawn("npm", args, {
    stdio: "inherit",
    env: process.env
  });

  children.push(child);

  child.on("exit", (code) => {
    if (code && code !== 0) {
      shutdown(code);
    }
  });
}

function shutdown(exitCode = 0) {
  for (const child of children) {
    if (!child.killed) {
      child.kill("SIGTERM");
    }
  }
  process.exit(exitCode);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

start("backend", ["run", "dev:backend"]);
start("frontend", ["run", "dev:frontend"]);
