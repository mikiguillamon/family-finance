export type Currency = "EUR" | "USD" | "ARS";
export type LiquidityType = "inmediata" | "no_inmediata" | "limitada";
export type TransactionType =
  | "income"
  | "expense"
  | "transfer"
  | "adjustment"
  | "saving_contribution";
export type GoalStatus = "active" | "achieved" | "paused";
export type AccountType = "bank" | "cash" | "card" | "wallet" | "savings";

export interface User {
  id: string;
  email: string;
  fullName: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  baseCurrency: Currency;
  timezone: string;
}

export interface Membership {
  id: string;
  workspaceId: string;
  userId: string;
  role: "owner" | "member";
}

export interface Category {
  id: string;
  workspaceId: string;
  name: string;
  kind: "income" | "expense" | "transfer" | "system";
}

export interface Account {
  id: string;
  workspaceId: string;
  name: string;
  type: AccountType;
  currency: Currency;
  liquidityType: LiquidityType;
  currentBalance: number;
}

export interface Transaction {
  id: string;
  workspaceId: string;
  date: string;
  description: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  categoryId?: string;
  fromAccountId?: string;
  toAccountId?: string;
  ownerUserId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  workspaceId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  monthlyContributionTarget: number;
  currency: Currency;
  liquidityType: LiquidityType;
  description: string;
  status: GoalStatus;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  workspaceId: string;
  month: string;
  amount: number;
  sourceAccountId?: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  workspaceId: string;
  month: string;
  categoryId: string;
  plannedAmount: number;
  currency: Currency;
}

export interface RecurringRule {
  id: string;
  workspaceId: string;
  name: string;
  amount: number;
  currency: Currency;
  cadence: "monthly";
  categoryId?: string;
  type: TransactionType;
  appliedMonths?: string[];
}

export interface RecurringRuleExecutionResult {
  workspaceId: string;
  month: string;
  createdCount: number;
  skippedCount: number;
  createdRuleIds: string[];
  skippedRuleIds: string[];
  createdTransactions: Transaction[];
}

export interface MonthlySnapshot {
  id: string;
  workspaceId: string;
  month: string;
  income: number;
  expense: number;
  saving: number;
  currency: Currency;
}

export interface ImportBatch {
  id: string;
  workspaceId: string;
  source: "csv" | "xlsx" | "pasted";
  importedAt: string;
  rows: number;
}

export interface AuditEvent {
  id: string;
  workspaceId: string;
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  email: string;
  role: "member";
  status: "pending";
  createdAt: string;
}

export interface SessionPayload {
  user: User;
  workspaces: Workspace[];
  memberships: Membership[];
  activeWorkspaceId: string;
}

export interface DashboardMetric {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative";
  detail?: string;
}

export interface CurrencyBalance {
  currency: Currency;
  amount: number;
  liquidityType: LiquidityType;
  accountNames: string[];
}

export interface DashboardSummary {
  workspace: Workspace;
  activeCurrency: Currency;
  availableCurrencies: Currency[];
  metrics: DashboardMetric[];
  savingsByCurrency: CurrencyBalance[];
  annual: {
    income: number;
    expense: number;
    saving: number;
    savingRate: number;
  };
  monthly: Array<{
    month: string;
    income: number;
    expense: number;
    saving: number;
  }>;
  spendingByCategory: Array<{
    category: string;
    amount: number;
  }>;
  goals: Goal[];
}

export interface MonthlyReport {
  month: string;
  income: number;
  expense: number;
  saving: number;
  budgets: Array<{
    category: string;
    planned: number;
    actual: number;
  }>;
}

export interface AnnualReport {
  year: number;
  totals: {
    income: number;
    expense: number;
    saving: number;
  };
  months: MonthlyReport[];
}

export interface WorkspaceData {
  users: User[];
  workspaces: Workspace[];
  memberships: Membership[];
  invitations: WorkspaceInvitation[];
  categories: Category[];
  accounts: Account[];
  transactions: Transaction[];
  goals: Goal[];
  goalContributions: GoalContribution[];
  budgets: Budget[];
  recurringRules: RecurringRule[];
  snapshots: MonthlySnapshot[];
  imports: ImportBatch[];
  auditLog: AuditEvent[];
  fxRates: Record<Currency, number>;
}

export interface WorkspaceBackupReview {
  workspaceId: string;
  valid: boolean;
  warnings: string[];
  counts: Record<string, number>;
}

export interface TransactionImportCandidate {
  rowNumber: number;
  date: string;
  description: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  categoryId?: string;
  fromAccountId?: string;
  toAccountId?: string;
  ownerUserId?: string;
  notes?: string;
}

export interface TransactionImportError {
  rowNumber: number;
  message: string;
}

export interface TransactionImportPreview {
  workspaceId: string;
  filename: string;
  rows: number;
  validRows: TransactionImportCandidate[];
  duplicates: TransactionImportCandidate[];
  errors: TransactionImportError[];
  duplicatesDetected: number;
  status: "preview-ready";
  message: string;
}

export interface TransactionImportExecutionResult {
  workspaceId: string;
  filename: string;
  rows: number;
  createdCount: number;
  duplicateCount: number;
  errorCount: number;
  createdTransactions: Transaction[];
  duplicates: TransactionImportCandidate[];
  errors: TransactionImportError[];
  importBatch: ImportBatch;
  status: "imported";
  message: string;
}

export interface GoogleSheetsBootstrapWorkspaceResult {
  workspaceId: string;
  transactionCount: number;
  accountCount: number;
  budgetCount: number;
  goalCount: number;
}

export interface GoogleSheetsBootstrapResult {
  source: "google-sheets";
  target: "postgres";
  workspacesImported: number;
  imported: GoogleSheetsBootstrapWorkspaceResult[];
  status: "bootstrap-complete";
  message: string;
}

export interface TransactionFilter {
  workspaceId: string;
  year?: number;
  month?: string;
  categoryId?: string;
  type?: TransactionType;
}

export interface FinanceRepository {
  getSession(userId: string): Promise<SessionPayload>;
  listWorkspaces(userId: string): Promise<Workspace[]>;
  createWorkspace(name: string, ownerUserId: string): Promise<Workspace>;
  inviteMember(
    workspaceId: string,
    email: string
  ): Promise<WorkspaceInvitation>;
  listCategories(workspaceId: string): Promise<Category[]>;
  createCategory(input: Omit<Category, "id">): Promise<Category>;
  listRecurringRules(workspaceId: string): Promise<RecurringRule[]>;
  createRecurringRule(input: Omit<RecurringRule, "id">): Promise<RecurringRule>;
  executeRecurringRules(
    workspaceId: string,
    month: string
  ): Promise<RecurringRuleExecutionResult>;
  listAccounts(workspaceId: string): Promise<Account[]>;
  updateAccount(
    workspaceId: string,
    accountId: string,
    patch: Partial<Account>
  ): Promise<Account>;
  listTransactions(filter: TransactionFilter): Promise<Transaction[]>;
  createTransaction(
    input: Omit<Transaction, "id" | "createdAt" | "updatedAt">
  ): Promise<Transaction>;
  updateTransaction(
    workspaceId: string,
    transactionId: string,
    patch: Partial<Transaction>
  ): Promise<Transaction>;
  listGoals(workspaceId: string): Promise<Goal[]>;
  listGoalContributions(workspaceId: string): Promise<GoalContribution[]>;
  createGoal(input: Omit<Goal, "id">): Promise<Goal>;
  updateGoal(
    workspaceId: string,
    goalId: string,
    patch: Partial<Goal>
  ): Promise<Goal>;
  addGoalContribution(
    input: Omit<GoalContribution, "id" | "createdAt">
  ): Promise<GoalContribution>;
  applyGoalDistribution(
    workspaceId: string,
    month: string,
    currency: Currency,
    totalAmount: number,
    percentages: Record<string, number>
  ): Promise<GoalContribution[]>;
  listBudgets(workspaceId: string, month?: string): Promise<Budget[]>;
  upsertBudget(input: Omit<Budget, "id"> & { id?: string }): Promise<Budget>;
  importWorkspaceData(
    workspaceId: string,
    backup: WorkspaceData
  ): Promise<WorkspaceData>;
  getWorkspaceData(workspaceId: string): Promise<WorkspaceData>;
}
