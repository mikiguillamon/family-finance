import { Pool, PoolClient } from "pg";
import { WorkspaceData } from "@family-finance/domain";

export interface PostgresGateway {
  loadWorkspaceData(): Promise<WorkspaceData>;
  saveWorkspaceData(data: WorkspaceData): Promise<void>;
}

type CollectionKey = Exclude<keyof WorkspaceData, "fxRates">;

const collectionTableMap: Record<CollectionKey, string> = {
  users: "users",
  workspaces: "workspaces",
  memberships: "memberships",
  invitations: "invitations",
  categories: "categories",
  accounts: "accounts",
  accountAdjustments: "account_adjustments",
  transactions: "transactions",
  goals: "goals",
  goalContributions: "goal_contributions",
  budgets: "budgets",
  recurringRules: "recurring_rules",
  snapshots: "snapshots",
  imports: "imports",
  auditLog: "audit_log"
};

const collectionKeys = Object.keys(collectionTableMap) as CollectionKey[];

const DEFAULT_WORKSPACE_DATA: WorkspaceData = {
  users: [],
  workspaces: [],
  memberships: [],
  invitations: [],
  categories: [],
  accounts: [],
  accountAdjustments: [],
  transactions: [],
  goals: [],
  goalContributions: [],
  budgets: [],
  recurringRules: [],
  snapshots: [],
  imports: [],
  auditLog: [],
  fxRates: {
    EUR: 1,
    USD: 1,
    ARS: 1
  }
};

export class InMemoryPostgresGateway implements PostgresGateway {
  private data: WorkspaceData;

  constructor(seed: WorkspaceData = cloneDefaultWorkspaceData()) {
    this.data = JSON.parse(JSON.stringify(seed)) as WorkspaceData;
  }

  async loadWorkspaceData(): Promise<WorkspaceData> {
    return JSON.parse(JSON.stringify(this.data)) as WorkspaceData;
  }

  async saveWorkspaceData(data: WorkspaceData): Promise<void> {
    this.data = JSON.parse(JSON.stringify(data)) as WorkspaceData;
  }
}

export class PgWorkspaceStateGateway implements PostgresGateway {
  private readonly pool: Pool;

  constructor(databaseUrl: string) {
    this.pool = new Pool({
      connectionString: databaseUrl
    });
  }

  async loadWorkspaceData(): Promise<WorkspaceData> {
    await this.ensureSchema();

    const data = cloneDefaultWorkspaceData();

    for (const collectionKey of collectionKeys) {
      const tableName = collectionTableMap[collectionKey];
      const result = await this.pool.query<{ payload: unknown }>(
        `SELECT payload FROM ${tableName} ORDER BY seq ASC`
      );
      setCollection(
        data,
        collectionKey,
        result.rows.map((row) => row.payload)
      );
    }

    const fxRates = await this.pool.query<{ currency: string; rate: number }>(
      "SELECT currency, rate FROM fx_rates ORDER BY currency ASC"
    );

    data.fxRates = fxRates.rows.reduce(
      (acc, row) => ({
        ...acc,
        [row.currency]: Number(row.rate)
      }),
      {} as WorkspaceData["fxRates"]
    );

    if (!Object.keys(data.fxRates).length) {
      data.fxRates = { ...DEFAULT_WORKSPACE_DATA.fxRates };
    }

    return data;
  }

  async saveWorkspaceData(data: WorkspaceData): Promise<void> {
    await this.ensureSchema();

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      for (const collectionKey of collectionKeys) {
        const tableName = collectionTableMap[collectionKey];
        await client.query(`TRUNCATE TABLE ${tableName}`);

        const collection = getCollection(data, collectionKey);
        for (const [index, item] of collection.entries()) {
          const identifier =
            typeof item.id === "string"
              ? item.id
              : `${collectionKey}-${index + 1}`;
          const workspaceId =
            typeof item.workspaceId === "string"
              ? item.workspaceId
              : collectionKey === "workspaces"
                ? identifier
                : null;
          await client.query(
            `INSERT INTO ${tableName} (id, workspace_id, seq, payload) VALUES ($1, $2, $3, $4::jsonb)`,
            [identifier, workspaceId, index, JSON.stringify(item)]
          );
        }
      }

      await client.query("TRUNCATE TABLE fx_rates");
      for (const [currency, rate] of Object.entries(data.fxRates)) {
        await client.query(
          "INSERT INTO fx_rates (currency, rate) VALUES ($1, $2)",
          [currency, rate]
        );
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  private async ensureSchema() {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      for (const tableName of Object.values(collectionTableMap)) {
        await this.ensureCollectionTable(client, tableName);
      }
      await client.query(`
        CREATE TABLE IF NOT EXISTS fx_rates (
          currency TEXT PRIMARY KEY,
          rate DOUBLE PRECISION NOT NULL
        )
      `);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  private async ensureCollectionTable(client: PoolClient, tableName: string) {
    await client.query(`
      CREATE TABLE IF NOT EXISTS ${tableName} (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NULL,
        seq INTEGER NOT NULL,
        payload JSONB NOT NULL
      )
    `);
  }
}

function cloneDefaultWorkspaceData(): WorkspaceData {
  return JSON.parse(JSON.stringify(DEFAULT_WORKSPACE_DATA)) as WorkspaceData;
}

function setCollection(
  data: WorkspaceData,
  key: CollectionKey,
  items: unknown[]
) {
  (data as unknown as Record<string, unknown>)[key] = items;
}

function getCollection(
  data: WorkspaceData,
  key: CollectionKey
): Array<Record<string, unknown>> {
  return (
    (data as unknown as Record<string, Array<Record<string, unknown>>>)[key] ||
    []
  );
}
