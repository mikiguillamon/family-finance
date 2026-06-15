import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";

const distIndexPath = "src/frontend/dist/index.html";
const backendDistDir = "src/backend/dist";

if (!existsSync(distIndexPath)) {
  console.error(
    `Frontend build artifact missing at ${distIndexPath}. Run npm run build first.`
  );
  process.exit(1);
}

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

const backendEntry = await findMainFile(backendDistDir);

if (!backendEntry) {
  console.error("Backend build artifact missing. Run npm run build first.");
  process.exit(1);
}

const child = spawn(process.execPath, [backendEntry], {
  stdio: "inherit",
  env: {
    ...process.env,
    SKIP_LISTEN: "1"
  }
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
