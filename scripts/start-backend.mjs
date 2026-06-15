import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");
const backendDistDir = path.join(repoRoot, "src/backend/dist");

async function findMainFile(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await findMainFile(fullPath);
      if (nested) {
        files.push(nested);
      }
      continue;
    }
    if (entry.isFile() && entry.name === "main.js") {
      files.push(fullPath);
    }
  }

  return (
    files.sort((left, right) => {
      const leftScore = left.includes(`${path.sep}backend${path.sep}`) ? 0 : 1;
      const rightScore = right.includes(`${path.sep}backend${path.sep}`)
        ? 0
        : 1;
      if (leftScore !== rightScore) {
        return leftScore - rightScore;
      }
      return left.length - right.length;
    })[0] || null
  );
}

if (!existsSync(backendDistDir)) {
  console.error("Backend build output not found. Run `npm run build` first.");
  process.exit(1);
}

const entrypoint = await findMainFile(backendDistDir);

if (!entrypoint) {
  console.error("Unable to locate backend entrypoint inside src/backend/dist.");
  process.exit(1);
}

const child = spawn(process.execPath, [entrypoint], {
  stdio: "inherit",
  env: process.env
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
