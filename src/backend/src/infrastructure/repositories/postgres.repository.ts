import { Injectable } from "@nestjs/common";
import { WorkspaceData } from "@family-finance/domain";
import { env } from "../../config/env";
import {
  InMemoryPostgresGateway,
  PgWorkspaceStateGateway,
  PostgresGateway
} from "./postgres.gateway";
import { WorkspaceDataRepository } from "./workspace-data.repository";

@Injectable()
export class PostgresConfigurationError extends Error {}

export type PostgresRepositoryOptions = {
  gateway?: PostgresGateway;
  databaseUrl?: string;
};

@Injectable()
export class PostgresFinanceRepository extends WorkspaceDataRepository {
  private cache: WorkspaceData | null = null;
  private readonly gateway: PostgresGateway;

  constructor(options: PostgresRepositoryOptions = {}) {
    super();

    if (options.gateway) {
      this.gateway = options.gateway;
      return;
    }

    const databaseUrl = options.databaseUrl || env.postgresDatabaseUrl;

    if (!databaseUrl) {
      throw new PostgresConfigurationError(
        "Postgres provider requires DATABASE_URL when DATA_PROVIDER=postgres."
      );
    }

    this.gateway = new PgWorkspaceStateGateway(databaseUrl);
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

export { InMemoryPostgresGateway };
