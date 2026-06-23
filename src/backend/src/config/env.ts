import { existsSync } from "node:fs";
import path from "node:path";

function resolveWorkspacePath(inputPath: string) {
  if (path.isAbsolute(inputPath)) {
    return inputPath;
  }

  const candidates = [
    path.resolve(process.cwd(), inputPath),
    path.resolve(process.cwd(), "..", "..", inputPath),
    path.resolve(__dirname, "..", "..", "..", "..", "..", "..", inputPath)
  ];

  return candidates.find((candidate) => existsSync(candidate)) || candidates[0];
}

export const env = {
  host: process.env.HOST || "127.0.0.1",
  port: Number(process.env.PORT || 4000),
  dataProvider: process.env.DATA_PROVIDER || "local-json",
  dataFile: resolveWorkspacePath(
    process.env.DATA_FILE || "src/backend/data/sheets-db.json"
  ),
  googleSpreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "",
  googleServiceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "",
  googlePrivateKey: process.env.GOOGLE_PRIVATE_KEY || "",
  postgresDatabaseUrl: process.env.DATABASE_URL || ""
};
