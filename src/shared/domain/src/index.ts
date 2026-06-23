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
  openingBalance: number;
  openingBalanceDate: string;
}

export interface AccountAdjustment {
  id: string;
  workspaceId: string;
  accountId: string;
  date: string;
  amount: number;
  reason: string;
  notes?: string;
  createdAt: string;
}

export interface AccountBalanceSnapshot {
  workspaceId: string;
  accountId: string;
  openingBalance: number;
  openingBalanceDate: string;
  trackedTransactionDelta: number;
  adjustmentDelta: number;
  calculatedBalance: number;
  adjustments: AccountAdjustment[];
}

export interface TreasuryAccountSummary {
  account: Account;
  calculatedBalance: number;
  monthInflow: number;
  monthOutflow: number;
  monthDelta: number;
  adjustmentDelta: number;
  trackedTransactionDelta: number;
}

export interface TreasuryAlert {
  severity: "info" | "warning";
  accountId?: string;
  message: string;
}

export interface TreasurySummary {
  workspace: Workspace;
  month: string;
  totals: {
    openingBalance: number;
    currentBalance: number;
    monthInflow: number;
    monthOutflow: number;
    monthDelta: number;
  };
  balancesByCurrency: Array<{
    currency: Currency;
    amount: number;
    accountCount: number;
  }>;
  accounts: TreasuryAccountSummary[];
  alerts: TreasuryAlert[];
}

export interface AccountLedgerEntry {
  id: string;
  date: string;
  kind: "opening_balance" | "transaction" | "adjustment";
  label: string;
  amount: number;
  runningBalance: number;
  direction: "inflow" | "outflow" | "neutral";
  transactionType?: TransactionType;
  counterpartyAccountName?: string;
  notes?: string;
}

export interface AccountLedgerView {
  workspaceId: string;
  month: string;
  account: Account;
  openingBalance: number;
  openingBalanceDate: string;
  trackedTransactionDelta: number;
  adjustmentDelta: number;
  currentCalculatedBalance: number;
  monthInflow: number;
  monthOutflow: number;
  monthDelta: number;
  entries: AccountLedgerEntry[];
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

export interface ExecutiveHomeAlert {
  severity: "info" | "warning";
  title: string;
  message: string;
  route: "/tesoreria" | "/planificacion" | "/patrimonio";
}

export interface ExecutiveGoalHighlight {
  id: string;
  name: string;
  currentAmount: number;
  targetAmount: number;
  progressPercent: number;
  monthlyContributionTarget: number;
  etaLabel: string;
  currency: Currency;
}

export interface ExecutiveHomeSummary {
  workspace: Workspace;
  activeCurrency: Currency;
  availableCurrencies: Currency[];
  year: number;
  month: string;
  heroMetrics: Array<{
    label: string;
    value: string;
    tone?: "neutral" | "positive" | "negative";
    detail: string;
  }>;
  liquidityByAccount: Array<{
    accountId: string;
    accountName: string;
    currency: Currency;
    amount: number;
    liquidityType: LiquidityType;
    sharePercent: number;
  }>;
  monthlyCashTrend: Array<{
    month: string;
    income: number;
    expense: number;
    net: number;
  }>;
  alerts: ExecutiveHomeAlert[];
  goals: ExecutiveGoalHighlight[];
  insight: {
    title: string;
    body: string;
  };
  runwayMonths: number | null;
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

export interface PlanningCategoryStatus {
  categoryId: string;
  categoryName: string;
  planned: number;
  actual: number;
  variance: number;
  projectedClose: number;
  status: "on_track" | "over" | "unplanned";
}

export interface PlanningSummary {
  workspaceId: string;
  month: string;
  totals: {
    income: number;
    plannedTotal: number;
    actualTotal: number;
    remainingBudget: number;
    projectedClosingExpense: number;
    projectedNet: number;
  };
  categories: PlanningCategoryStatus[];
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
  accountAdjustments: AccountAdjustment[];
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
  accountId?: string;
  search?: string;
  type?: TransactionType;
}

export interface TransactionsWorkspaceSummary {
  workspaceId: string;
  appliedFilters: {
    year?: number;
    month?: string;
    categoryId?: string;
    accountId?: string;
    search?: string;
    type?: TransactionType;
  };
  totals: {
    visibleCount: number;
    incomeCount: number;
    expenseCount: number;
    transferCount: number;
    inflowTotal: number;
    outflowTotal: number;
    netTotal: number;
    needsReviewCount: number;
  };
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
  listAccountAdjustments(
    workspaceId: string,
    accountId: string
  ): Promise<AccountAdjustment[]>;
  createAccountAdjustment(
    input: Omit<AccountAdjustment, "id" | "createdAt">
  ): Promise<AccountAdjustment>;
  listTransactions(filter: TransactionFilter): Promise<Transaction[]>;
  getTransactionsWorkspaceSummary?(
    filter: TransactionFilter
  ): Promise<TransactionsWorkspaceSummary>;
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
  getPlanningSummary?(
    workspaceId: string,
    month: string
  ): Promise<PlanningSummary>;
  upsertBudget(input: Omit<Budget, "id"> & { id?: string }): Promise<Budget>;
  importWorkspaceData(
    workspaceId: string,
    backup: WorkspaceData
  ): Promise<WorkspaceData>;
  getWorkspaceData(workspaceId: string): Promise<WorkspaceData>;
}
