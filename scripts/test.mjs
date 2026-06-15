import { spawn } from "node:child_process";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: "inherit",
      env: process.env
    });

    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(
        new Error(
          `${command} ${args.join(" ")} failed with code ${code ?? "unknown"}`
        )
      );
    });

    child.on("error", reject);
  });
}

await run("npm", ["run", "build", "--workspaces"]);
await run(process.execPath, ["--test", "tests/api.integration.test.mjs"]);
