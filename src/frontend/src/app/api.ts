import {
  AnnualReport,
  Account,
  Budget,
  Category,
  Currency,
  DashboardSummary,
  GoogleSheetsBootstrapResult,
  Goal,
  GoalContribution,
  MonthlyReport,
  RecurringRule,
  RecurringRuleExecutionResult,
  SessionPayload,
  Transaction,
  TransactionImportExecutionResult,
  TransactionImportPreview,
  TransactionType,
  Workspace,
  WorkspaceBackupReview,
  WorkspaceData,
  WorkspaceInvitation
} from "@family-finance/domain";

type TransactionImportPayload =
  | {
      workspaceId: string;
      source: "file";
      filename: string;
      contentBase64: string;
    }
  | {
      workspaceId: string;
      source: "pasted";
      pastedText: string;
      filename?: string;
    };

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"
).replace(/\/$/, "");
const headers = {
  "Content-Type": "application/json",
  "x-user-id": "usr_chufi"
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers || {})
    }
  });
  if (!response.ok) {
    let message = `API ${response.status}`;
    try {
      const errorBody = (await response.json()) as {
        message?: string | string[];
      };
      if (Array.isArray(errorBody.message)) {
        message = errorBody.message.join(", ");
      } else if (errorBody.message) {
        message = errorBody.message;
      }
    } catch {
      // Ignore non-JSON error bodies and keep the generic status message.
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  session: () => request<SessionPayload>("/auth/session", { method: "POST" }),
  dashboard: (workspaceId: string, currency: Currency, year = 2026) =>
    request<DashboardSummary>(
      `/dashboard/summary?workspaceId=${workspaceId}&currency=${currency}&year=${year}`
    ),
  transactions: (
    workspaceId: string,
    filters?: { year?: number; month?: string; type?: TransactionType | "" }
  ) => {
    const searchParams = new URLSearchParams({ workspaceId });
    if (filters?.year) searchParams.set("year", String(filters.year));
    if (filters?.month) searchParams.set("month", filters.month);
    if (filters?.type) searchParams.set("type", filters.type);
    return request<Transaction[]>(`/transactions?${searchParams.toString()}`);
  },
  createTransaction: (
    payload: Omit<Transaction, "id" | "createdAt" | "updatedAt">
  ) =>
    request<Transaction>("/transactions", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  updateTransaction: (
    workspaceId: string,
    transactionId: string,
    patch: Partial<Omit<Transaction, "id" | "createdAt" | "updatedAt">>
  ) =>
    request<Transaction>(`/transactions/${transactionId}`, {
      method: "PATCH",
      body: JSON.stringify({ workspaceId, ...patch })
    }),
  workspaces: () => request<Workspace[]>("/workspaces"),
  createWorkspace: (name: string) =>
    request<Workspace>("/workspaces", {
      method: "POST",
      body: JSON.stringify({ name })
    }),
  workspaceBackup: (workspaceId: string) =>
    request<WorkspaceData>(`/workspaces/${workspaceId}/backup`),
  reviewWorkspaceBackup: (workspaceId: string, backup: WorkspaceData) =>
    request<WorkspaceBackupReview>(`/workspaces/${workspaceId}/backup-review`, {
      method: "POST",
      body: JSON.stringify({ backup })
    }),
  importWorkspaceBackup: (workspaceId: string, backup: WorkspaceData) =>
    request<WorkspaceData>(`/workspaces/${workspaceId}/backup-import`, {
      method: "POST",
      body: JSON.stringify({ backup, confirm: "IMPORT_WORKSPACE_BACKUP" })
    }),
  inviteWorkspaceMember: (workspaceId: string, email: string) =>
    request<WorkspaceInvitation>(`/workspaces/${workspaceId}/invitations`, {
      method: "POST",
      body: JSON.stringify({ email })
    }),
  goals: (workspaceId: string) =>
    request<Goal[]>(`/goals?workspaceId=${workspaceId}`),
  goalContributions: (workspaceId: string) =>
    request<GoalContribution[]>(
      `/goals/contributions?workspaceId=${workspaceId}`
    ),
  createGoal: (payload: Omit<Goal, "id">) =>
    request<Goal>("/goals", { method: "POST", body: JSON.stringify(payload) }),
  recurringRules: (workspaceId: string) =>
    request<RecurringRule[]>(`/recurring-rules?workspaceId=${workspaceId}`),
  createRecurringRule: (payload: Omit<RecurringRule, "id">) =>
    request<RecurringRule>("/recurring-rules", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  executeRecurringRules: (payload: { workspaceId: string; month: string }) =>
    request<RecurringRuleExecutionResult>("/recurring-rules/execute", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  distributeGoals: (payload: {
    workspaceId: string;
    month: string;
    currency: Currency;
    totalAmount: number;
    percentages: Record<string, number>;
  }) =>
    request("/goals/distributions/monthly", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  budgets: (workspaceId: string, month = "2026-06") =>
    request<Budget[]>(`/budgets?workspaceId=${workspaceId}&month=${month}`),
  saveBudget: (payload: Omit<Budget, "id"> & { id?: string }) =>
    request<Budget>("/budgets", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  annualReport: (workspaceId: string, year = 2026) =>
    request<AnnualReport>(
      `/reports/annual?workspaceId=${workspaceId}&year=${year}`
    ),
  monthlyReport: (workspaceId: string, month = "2026-06") =>
    request<MonthlyReport>(
      `/reports/monthly?workspaceId=${workspaceId}&month=${month}`
    ),
  accounts: (workspaceId: string) =>
    request<Account[]>(`/accounts?workspaceId=${workspaceId}`),
  updateAccountBalance: (
    workspaceId: string,
    accountId: string,
    currentBalance: number
  ) =>
    request<Account>(`/accounts/${accountId}`, {
      method: "PATCH",
      body: JSON.stringify({ workspaceId, currentBalance })
    }),
  categories: (workspaceId: string) =>
    request<Category[]>(`/settings/categories?workspaceId=${workspaceId}`),
  createCategory: (payload: Pick<Category, "workspaceId" | "name" | "kind">) =>
    request<Category>("/settings/categories", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  currencies: () => request<Currency[]>("/settings/currencies"),
  providerStatus: () =>
    request<{
      provider: string;
      ready: boolean;
      checks: Record<string, boolean>;
    }>("/settings/provider-status"),
  bootstrapGoogleSheetsToPostgres: (payload: { workspaceId?: string }) =>
    request<GoogleSheetsBootstrapResult>(
      "/settings/bootstrap/google-sheets-to-postgres",
      {
        method: "POST",
        body: JSON.stringify(payload)
      }
    ),
  transactionImportPreview: (payload: TransactionImportPayload) =>
    request<TransactionImportPreview>("/transactions/import", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  transactionImportExecute: (payload: TransactionImportPayload) =>
    request<TransactionImportExecutionResult>("/transactions/import/execute", {
      method: "POST",
      body: JSON.stringify(payload)
    })
};
