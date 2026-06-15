"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
exports.env = {
    host: process.env.HOST || "127.0.0.1",
    port: Number(process.env.PORT || 4000),
    dataProvider: process.env.DATA_PROVIDER || "local-json",
    dataFile: process.env.DATA_FILE ||
        "src/backend/data/sheets-db.json",
    googleSpreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "",
    googleServiceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "",
    googlePrivateKey: process.env.GOOGLE_PRIVATE_KEY || ""
};
