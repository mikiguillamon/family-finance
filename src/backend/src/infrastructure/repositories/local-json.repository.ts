import { Injectable } from "@nestjs/common";
import { promises as fs } from "node:fs";
import { WorkspaceData } from "@family-finance/domain";
import { env } from "../../config/env";
import { WorkspaceDataRepository } from "./workspace-data.repository";

@Injectable()
export class LocalJsonFinanceRepository extends WorkspaceDataRepository {
  private cache: WorkspaceData | null = null;

  protected async loadData(): Promise<WorkspaceData> {
    if (this.cache) return this.cache;
    const file = await fs.readFile(env.dataFile, "utf8");
    this.cache = JSON.parse(file) as WorkspaceData;
    return this.cache;
  }

  protected async persistData(data: WorkspaceData) {
    this.cache = data;
    await fs.writeFile(env.dataFile, JSON.stringify(data, null, 2), "utf8");
  }
}
