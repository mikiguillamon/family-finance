import { google, sheets_v4 } from "googleapis";
import { Currency, WorkspaceData } from "@family-finance/domain";

type FlatRow = Record<string, string>;

export interface GoogleSheetsGateway {
  loadWorkspaceData(): Promise<WorkspaceData>;
  saveWorkspaceData(data: WorkspaceData): Promise<void>;
}

type TabDefinition<T> = {
  title: string;
  headers: string[];
  toRows: (data: WorkspaceData) => T[];
  applyRows: (target: WorkspaceData, rows: T[]) => void;
  fromRow: (row: FlatRow) => T;
  toRow: (row: T) => FlatRow;
};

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

function getString(row: FlatRow, key: string) {
  return row[key] || "";
}

function getOptionalString(row: FlatRow, key: string) {
  const value = getString(row, key).trim();
  return value ? value : undefined;
}

function getNumber(row: FlatRow, key: string) {
  const value = getString(row, key);
  return value ? Number(value) : 0;
}

const tabDefinitions: Array<TabDefinition<any>> = [
  {
    title: "users",
    headers: ["id", "email", "fullName"],
    toRows: (data) => data.users,
    applyRows: (target, rows) => {
      target.users = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      email: getString(row, "email"),
      fullName: getString(row, "fullName")
    }),
    toRow: (row) => row
  },
  {
    title: "workspaces",
    headers: ["id", "name", "slug", "baseCurrency", "timezone"],
    toRows: (data) => data.workspaces,
    applyRows: (target, rows) => {
      target.workspaces = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      name: getString(row, "name"),
      slug: getString(row, "slug"),
      baseCurrency: getString(row, "baseCurrency") as Currency,
      timezone: getString(row, "timezone")
    }),
    toRow: (row) => row
  },
  {
    title: "memberships",
    headers: ["id", "workspaceId", "userId", "role"],
    toRows: (data) => data.memberships,
    applyRows: (target, rows) => {
      target.memberships = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      userId: getString(row, "userId"),
      role: getString(row, "role") as "owner" | "member"
    }),
    toRow: (row) => row
  },
  {
    title: "invitations",
    headers: ["id", "workspaceId", "email", "role", "status", "createdAt"],
    toRows: (data) => data.invitations,
    applyRows: (target, rows) => {
      target.invitations = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      email: getString(row, "email"),
      role: getString(row, "role") as "member",
      status: getString(row, "status") as "pending",
      createdAt: getString(row, "createdAt")
    }),
    toRow: (row) => row
  },
  {
    title: "categories",
    headers: ["id", "workspaceId", "name", "kind"],
    toRows: (data) => data.categories,
    applyRows: (target, rows) => {
      target.categories = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      name: getString(row, "name"),
      kind: getString(row, "kind") as
        | "income"
        | "expense"
        | "transfer"
        | "system"
    }),
    toRow: (row) => row
  },
  {
    title: "accounts",
    headers: [
      "id",
      "workspaceId",
      "name",
      "type",
      "currency",
      "liquidityType",
      "currentBalance",
      "openingBalance",
      "openingBalanceDate"
    ],
    toRows: (data) => data.accounts,
    applyRows: (target, rows) => {
      target.accounts = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      name: getString(row, "name"),
      type: getString(row, "type") as any,
      currency: getString(row, "currency") as Currency,
      liquidityType: getString(row, "liquidityType") as any,
      currentBalance: getNumber(row, "currentBalance"),
      openingBalance: getNumber(row, "openingBalance"),
      openingBalanceDate: getString(row, "openingBalanceDate")
    }),
    toRow: (row) => ({
      ...row,
      currentBalance: String(row.currentBalance),
      openingBalance: String(row.openingBalance),
      openingBalanceDate: row.openingBalanceDate
    })
  },
  {
    title: "accountAdjustments",
    headers: [
      "id",
      "workspaceId",
      "accountId",
      "date",
      "amount",
      "reason",
      "notes",
      "createdAt"
    ],
    toRows: (data) => data.accountAdjustments,
    applyRows: (target, rows) => {
      target.accountAdjustments = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      accountId: getString(row, "accountId"),
      date: getString(row, "date"),
      amount: getNumber(row, "amount"),
      reason: getString(row, "reason"),
      notes: getOptionalString(row, "notes"),
      createdAt: getString(row, "createdAt")
    }),
    toRow: (row) => ({
      ...row,
      amount: String(row.amount),
      notes: row.notes || ""
    })
  },
  {
    title: "transactions",
    headers: [
      "id",
      "workspaceId",
      "date",
      "description",
      "amount",
      "currency",
      "type",
      "categoryId",
      "fromAccountId",
      "toAccountId",
      "ownerUserId",
      "notes",
      "createdAt",
      "updatedAt"
    ],
    toRows: (data) => data.transactions,
    applyRows: (target, rows) => {
      target.transactions = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      date: getString(row, "date"),
      description: getString(row, "description"),
      amount: getNumber(row, "amount"),
      currency: getString(row, "currency") as Currency,
      type: getString(row, "type") as any,
      categoryId: getOptionalString(row, "categoryId"),
      fromAccountId: getOptionalString(row, "fromAccountId"),
      toAccountId: getOptionalString(row, "toAccountId"),
      ownerUserId: getOptionalString(row, "ownerUserId"),
      notes: getOptionalString(row, "notes"),
      createdAt: getString(row, "createdAt"),
      updatedAt: getString(row, "updatedAt")
    }),
    toRow: (row) => ({
      ...row,
      amount: String(row.amount),
      categoryId: row.categoryId || "",
      fromAccountId: row.fromAccountId || "",
      toAccountId: row.toAccountId || "",
      ownerUserId: row.ownerUserId || "",
      notes: row.notes || ""
    })
  },
  {
    title: "goals",
    headers: [
      "id",
      "workspaceId",
      "name",
      "targetAmount",
      "currentAmount",
      "monthlyContributionTarget",
      "currency",
      "liquidityType",
      "description",
      "status"
    ],
    toRows: (data) => data.goals,
    applyRows: (target, rows) => {
      target.goals = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      name: getString(row, "name"),
      targetAmount: getNumber(row, "targetAmount"),
      currentAmount: getNumber(row, "currentAmount"),
      monthlyContributionTarget: getNumber(row, "monthlyContributionTarget"),
      currency: getString(row, "currency") as Currency,
      liquidityType: getString(row, "liquidityType") as any,
      description: getString(row, "description"),
      status: getString(row, "status") as any
    }),
    toRow: (row) => ({
      ...row,
      targetAmount: String(row.targetAmount),
      currentAmount: String(row.currentAmount),
      monthlyContributionTarget: String(row.monthlyContributionTarget)
    })
  },
  {
    title: "goalContributions",
    headers: [
      "id",
      "goalId",
      "workspaceId",
      "month",
      "amount",
      "sourceAccountId",
      "createdAt"
    ],
    toRows: (data) => data.goalContributions,
    applyRows: (target, rows) => {
      target.goalContributions = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      goalId: getString(row, "goalId"),
      workspaceId: getString(row, "workspaceId"),
      month: getString(row, "month"),
      amount: getNumber(row, "amount"),
      sourceAccountId: getOptionalString(row, "sourceAccountId"),
      createdAt: getString(row, "createdAt")
    }),
    toRow: (row) => ({
      ...row,
      amount: String(row.amount),
      sourceAccountId: row.sourceAccountId || ""
    })
  },
  {
    title: "budgets",
    headers: [
      "id",
      "workspaceId",
      "month",
      "categoryId",
      "plannedAmount",
      "currency"
    ],
    toRows: (data) => data.budgets,
    applyRows: (target, rows) => {
      target.budgets = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      month: getString(row, "month"),
      categoryId: getString(row, "categoryId"),
      plannedAmount: getNumber(row, "plannedAmount"),
      currency: getString(row, "currency") as Currency
    }),
    toRow: (row) => ({
      ...row,
      plannedAmount: String(row.plannedAmount)
    })
  },
  {
    title: "recurringRules",
    headers: [
      "id",
      "workspaceId",
      "name",
      "amount",
      "currency",
      "cadence",
      "categoryId",
      "type"
    ],
    toRows: (data) => data.recurringRules,
    applyRows: (target, rows) => {
      target.recurringRules = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      name: getString(row, "name"),
      amount: getNumber(row, "amount"),
      currency: getString(row, "currency") as Currency,
      cadence: getString(row, "cadence") as "monthly",
      categoryId: getOptionalString(row, "categoryId"),
      type: getString(row, "type") as any
    }),
    toRow: (row) => ({
      ...row,
      amount: String(row.amount),
      categoryId: row.categoryId || ""
    })
  },
  {
    title: "snapshots",
    headers: [
      "id",
      "workspaceId",
      "month",
      "income",
      "expense",
      "saving",
      "currency"
    ],
    toRows: (data) => data.snapshots,
    applyRows: (target, rows) => {
      target.snapshots = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      month: getString(row, "month"),
      income: getNumber(row, "income"),
      expense: getNumber(row, "expense"),
      saving: getNumber(row, "saving"),
      currency: getString(row, "currency") as Currency
    }),
    toRow: (row) => ({
      ...row,
      income: String(row.income),
      expense: String(row.expense),
      saving: String(row.saving)
    })
  },
  {
    title: "imports",
    headers: ["id", "workspaceId", "source", "importedAt", "rows"],
    toRows: (data) => data.imports,
    applyRows: (target, rows) => {
      target.imports = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      source: getString(row, "source") as "csv" | "xlsx",
      importedAt: getString(row, "importedAt"),
      rows: getNumber(row, "rows")
    }),
    toRow: (row) => ({
      ...row,
      rows: String(row.rows)
    })
  },
  {
    title: "auditLog",
    headers: [
      "id",
      "workspaceId",
      "actorUserId",
      "action",
      "entityType",
      "entityId",
      "createdAt"
    ],
    toRows: (data) => data.auditLog,
    applyRows: (target, rows) => {
      target.auditLog = rows;
    },
    fromRow: (row) => ({
      id: getString(row, "id"),
      workspaceId: getString(row, "workspaceId"),
      actorUserId: getString(row, "actorUserId"),
      action: getString(row, "action"),
      entityType: getString(row, "entityType"),
      entityId: getString(row, "entityId"),
      createdAt: getString(row, "createdAt")
    }),
    toRow: (row) => row
  },
  {
    title: "fxRates",
    headers: ["currency", "rate"],
    toRows: (data) =>
      Object.entries(data.fxRates).map(([currency, rate]) => ({
        currency: currency as Currency,
        rate
      })),
    applyRows: (target, rows) => {
      target.fxRates = rows.reduce(
        (acc, row) => ({
          ...acc,
          [row.currency]: row.rate
        }),
        {} as Record<Currency, number>
      );
    },
    fromRow: (row) => ({
      currency: getString(row, "currency") as Currency,
      rate: getNumber(row, "rate")
    }),
    toRow: (row) => ({
      currency: row.currency,
      rate: String(row.rate)
    })
  }
];

export class InMemoryGoogleSheetsGateway implements GoogleSheetsGateway {
  constructor(private readonly sheets: Record<string, FlatRow[]> = {}) {}

  async loadWorkspaceData(): Promise<WorkspaceData> {
    const data = cloneDefaultWorkspaceData();
    for (const definition of tabDefinitions) {
      const rows = (this.sheets[definition.title] || []).map((row) => ({
        ...row
      }));
      definition.applyRows(
        data,
        rows.map((row) => definition.fromRow(row))
      );
    }
    return data;
  }

  async saveWorkspaceData(data: WorkspaceData): Promise<void> {
    for (const definition of tabDefinitions) {
      this.sheets[definition.title] = definition
        .toRows(data)
        .map((row) => definition.toRow(row));
    }
  }

  snapshot() {
    return JSON.parse(JSON.stringify(this.sheets)) as Record<string, FlatRow[]>;
  }
}

export class GoogleApiSheetsGateway implements GoogleSheetsGateway {
  private readonly sheetsClient: sheets_v4.Sheets;
  private readonly sheetTitles = new Set<string>();

  constructor(
    private readonly spreadsheetId: string,
    serviceAccountEmail: string,
    privateKey: string
  ) {
    const auth = new google.auth.JWT({
      email: serviceAccountEmail,
      key: privateKey,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"]
    });

    this.sheetsClient = google.sheets({
      version: "v4",
      auth
    });
  }

  async loadWorkspaceData(): Promise<WorkspaceData> {
    await this.refreshSheetTitles();
    const data = cloneDefaultWorkspaceData();

    for (const definition of tabDefinitions) {
      const rows = await this.readSheet(definition.title, definition.headers);
      definition.applyRows(
        data,
        rows.map((row) => definition.fromRow(row))
      );
    }

    return data;
  }

  async saveWorkspaceData(data: WorkspaceData): Promise<void> {
    await this.refreshSheetTitles();

    for (const definition of tabDefinitions) {
      await this.writeSheet(
        definition.title,
        definition.headers,
        definition.toRows(data).map((row) => definition.toRow(row))
      );
    }
  }

  private async refreshSheetTitles() {
    const response = await this.sheetsClient.spreadsheets.get({
      spreadsheetId: this.spreadsheetId
    });

    this.sheetTitles.clear();
    for (const sheet of response.data.sheets || []) {
      const title = sheet.properties?.title;
      if (title) {
        this.sheetTitles.add(title);
      }
    }
  }

  private async ensureSheet(title: string) {
    if (this.sheetTitles.has(title)) {
      return;
    }

    await this.sheetsClient.spreadsheets.batchUpdate({
      spreadsheetId: this.spreadsheetId,
      requestBody: {
        requests: [
          {
            addSheet: {
              properties: {
                title
              }
            }
          }
        ]
      }
    });

    this.sheetTitles.add(title);
  }

  private async readSheet(title: string, headers: string[]) {
    if (!this.sheetTitles.has(title)) {
      return [];
    }

    const response = await this.sheetsClient.spreadsheets.values.get({
      spreadsheetId: this.spreadsheetId,
      range: `${title}!A:ZZ`
    });

    const values = response.data.values || [];
    if (!values.length) {
      return [];
    }

    const headerRow = values[0] || headers;
    return values.slice(1).map((row) => {
      const flatRow: FlatRow = {};
      headerRow.forEach((header, index) => {
        flatRow[header] = row[index] || "";
      });
      return flatRow;
    });
  }

  private async writeSheet(title: string, headers: string[], rows: FlatRow[]) {
    await this.ensureSheet(title);

    const values = [
      headers,
      ...rows.map((row) => headers.map((header) => row[header] || ""))
    ];

    await this.sheetsClient.spreadsheets.values.update({
      spreadsheetId: this.spreadsheetId,
      range: `${title}!A1`,
      valueInputOption: "RAW",
      requestBody: {
        values
      }
    });
  }
}

function cloneDefaultWorkspaceData(): WorkspaceData {
  return JSON.parse(JSON.stringify(DEFAULT_WORKSPACE_DATA)) as WorkspaceData;
}
