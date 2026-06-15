import { Injectable } from "@nestjs/common";
import { WorkspaceData } from "@family-finance/domain";
import { env } from "../../config/env";
import {
  GoogleApiSheetsGateway,
  GoogleSheetsGateway,
  InMemoryGoogleSheetsGateway
} from "./google-sheets.gateway";
import { WorkspaceDataRepository } from "./workspace-data.repository";

export class GoogleSheetsConfigurationError extends Error {}

export type GoogleSheetsRepositoryOptions = {
  gateway?: GoogleSheetsGateway;
  spreadsheetId?: string;
  serviceAccountEmail?: string;
  privateKey?: string;
};

@Injectable()
export class GoogleSheetsFinanceRepository extends WorkspaceDataRepository {
  private cache: WorkspaceData | null = null;
  private readonly gateway: GoogleSheetsGateway;

  constructor(options: GoogleSheetsRepositoryOptions = {}) {
    super();

    if (options.gateway) {
      this.gateway = options.gateway;
      return;
    }

    const spreadsheetId = options.spreadsheetId || env.googleSpreadsheetId;
    const serviceAccountEmail =
      options.serviceAccountEmail || env.googleServiceAccountEmail;
    const privateKey = (options.privateKey || env.googlePrivateKey).replace(
      /\\n/g,
      "\n"
    );

    if (!spreadsheetId || !serviceAccountEmail || !privateKey) {
      throw new GoogleSheetsConfigurationError(
        "Google Sheets provider requires GOOGLE_SHEETS_SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY."
      );
    }

    this.gateway = new GoogleApiSheetsGateway(
      spreadsheetId,
      serviceAccountEmail,
      privateKey
    );
  }

  protected async loadData(): Promise<WorkspaceData> {
    if (this.cache) {
      return this.cache;
    }

    this.cache = await this.gateway.loadWorkspaceData();
    return this.cache;
  }

  protected async persistData(data: WorkspaceData): Promise<void> {
    this.cache = data;
    await this.gateway.saveWorkspaceData(data);
  }
}

export { InMemoryGoogleSheetsGateway };

export const GOOGLE_SHEETS_REPOSITORY_TOKEN =
  "GoogleSheetsFinanceRepository" satisfies keyof Record<string, string>;
