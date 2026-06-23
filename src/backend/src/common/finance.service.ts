import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  Account,
  AccountAdjustment,
  AccountBalanceSnapshot,
  AccountLedgerEntry,
  AccountLedgerView,
  AnnualReport,
  Budget,
  Category,
  Currency,
  DashboardSummary,
  ExecutiveHomeSummary,
  FinanceRepository,
  GoogleSheetsBootstrapResult,
  Goal,
  GoalContribution,
  ImportBatch,
  MonthlyReport,
  PlanningSummary,
  RecurringRule,
  RecurringRuleExecutionResult,
  SessionPayload,
  TreasuryAccountSummary,
  TreasurySummary,
  Transaction,
  TransactionImportExecutionResult,
  TransactionFilter,
  TransactionImportCandidate,
  TransactionImportError,
  TransactionImportPreview,
  TransactionsWorkspaceSummary,
  TransactionType,
  Workspace,
  WorkspaceBackupReview,
  WorkspaceData
} from "@family-finance/domain";
import {
  buildAnnualReport,
  buildDashboardSummary,
  buildMonthlyReport,
  formatAmount
} from "./analytics";
import { env } from "../config/env";
import {
  GoogleSheetsConfigurationError,
  GoogleSheetsFinanceRepository
} from "../infrastructure/repositories/google-sheets.repository";
import {
  PostgresConfigurationError,
  PostgresFinanceRepository
} from "../infrastructure/repositories/postgres.repository";
import * as XLSX from "xlsx";
import { randomUUID } from "node:crypto";

interface TransactionImportRequest {
  source?: "file" | "pasted";
  filename?: string;
  contentBase64?: string;
  pastedText?: string;
}

const multiSpaceDelimiter = "__MULTISPACE__";

const transactionTypeSet = new Set<TransactionType>([
  "income",
  "expense",
  "transfer",
  "adjustment",
  "saving_contribution"
]);
const categoryKindSet = new Set<Category["kind"]>([
  "income",
  "expense",
  "transfer",
  "system"
]);
const defaultTreasuryMonth = new Date().toISOString().slice(0, 7);

const headerAliases: Record<string, keyof TransactionImportCandidate> = {
  amount: "amount",
  category: "categoryId",
  categoryid: "categoryId",
  currency: "currency",
  date: "date",
  description: "description",
  fecha: "date",
  fromaccount: "fromAccountId",
  fromaccountid: "fromAccountId",
  importe: "amount",
  moneda: "currency",
  notes: "notes",
  observaciones: "notes",
  owner: "ownerUserId",
  owneruserid: "ownerUserId",
  toaccount: "toAccountId",
  toaccountid: "toAccountId",
  type: "type",
  tipo: "type"
};

function normalizeHeader(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function normalizeDate(value: string) {
  const trimmed = value.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const dayFirstMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dayFirstMatch) {
    const [, day, month, year] = dayFirstMatch;
    return `${year}-${month}-${day}`;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeAmount(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return Number.NaN;

  const compact = trimmed.replace(/[^\d,.-]/g, "");
  const commaCount = (compact.match(/,/g) || []).length;
  const dotCount = (compact.match(/\./g) || []).length;

  let sanitized = compact;

  if (commaCount > 0 && dotCount > 0) {
    const lastComma = compact.lastIndexOf(",");
    const lastDot = compact.lastIndexOf(".");

    if (lastDot > lastComma) {
      sanitized = compact.replace(/,/g, "");
    } else {
      sanitized = compact.replace(/\./g, "").replace(",", ".");
    }
  } else if (commaCount > 0) {
    sanitized =
      commaCount > 1 ? compact.replace(/,/g, "") : compact.replace(",", ".");
  } else if (dotCount > 1) {
    sanitized = compact.replace(/\./g, "");
  }

  return Number(sanitized);
}

function parseDelimitedLine(line: string, delimiter: string) {
  if (delimiter === multiSpaceDelimiter) {
    return line
      .split(/\s{2,}/)
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0);
  }

  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (char === '"') {
      if (inQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }

    if (char === delimiter && !inQuotes) {
      cells.push(current);
      current = "";
      continue;
    }

    current += char;
  }

  cells.push(current);
  return cells;
}

function detectDelimiter(lines: string[]) {
  if (lines.some((line) => line.includes("\t"))) {
    return "\t";
  }
  if (lines.some((line) => /\s{2,}/.test(line))) {
    return multiSpaceDelimiter;
  }
  return ",";
}

function normalizeTransactionType(value: string) {
  const normalized = normalizeHeader(value);

  if (
    ["transfer", "transferencia", "traspaso", "traspasos"].includes(normalized)
  ) {
    return "transfer" as TransactionType;
  }

  if (
    ["income", "ingreso", "ingresos", "nomina", "sueldo", "salary"].includes(
      normalized
    )
  ) {
    return "income" as TransactionType;
  }

  if (
    [
      "expense",
      "gasto",
      "gastos",
      "compra",
      "compras",
      "weekly",
      "viajes",
      "vivienda",
      "coche"
    ].includes(normalized)
  ) {
    return "expense" as TransactionType;
  }

  if (normalized === "savingcontribution" || normalized === "ahorro") {
    return "saving_contribution" as TransactionType;
  }

  if (normalized === "adjustment" || normalized === "ajuste") {
    return "adjustment" as TransactionType;
  }

  return value as TransactionType;
}

function normalizeMonth(value?: string) {
  if (!value) return defaultTreasuryMonth;
  return /^\d{4}-\d{2}$/.test(value) ? value : "";
}

function sortLedgerEntries(
  left: { date: string; kind: AccountLedgerEntry["kind"] },
  right: { date: string; kind: AccountLedgerEntry["kind"] }
) {
  const leftDate = normalizeDate(left.date);
  const rightDate = normalizeDate(right.date);

  if (leftDate !== rightDate) {
    return leftDate.localeCompare(rightDate);
  }

  const order: Record<AccountLedgerEntry["kind"], number> = {
    opening_balance: 0,
    transaction: 1,
    adjustment: 2
  };

  return order[left.kind] - order[right.kind];
}

@Injectable()
export class FinanceService {
  constructor(
    @Inject("FinanceRepository")
    private readonly repository: FinanceRepository
  ) {}

  getSession(userId: string): Promise<SessionPayload> {
    return this.repository.getSession(userId);
  }

  listWorkspaces(userId: string): Promise<Workspace[]> {
    return this.repository.listWorkspaces(userId);
  }

  createWorkspace(name: string, ownerUserId: string) {
    return this.repository.createWorkspace(name, ownerUserId);
  }

  inviteMember(workspaceId: string, email: string) {
    return this.repository.inviteMember(workspaceId, email);
  }

  listCategories(workspaceId: string): Promise<Category[]> {
    return this.repository.listCategories(workspaceId);
  }

  async createCategory(input: Omit<Category, "id">): Promise<Category> {
    const name = input.name.trim();
    if (!input.workspaceId || !name || !categoryKindSet.has(input.kind)) {
      throw new BadRequestException("Categoria invalida");
    }

    const current = await this.repository.listCategories(input.workspaceId);
    const duplicate = current.find(
      (category) =>
        category.kind === input.kind &&
        category.name.trim().toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
      throw new BadRequestException("Ya existe una categoria equivalente");
    }

    return this.repository.createCategory({
      ...input,
      name
    });
  }

  async getDashboardSummary(
    workspaceId: string,
    currency: Currency,
    year: number
  ): Promise<DashboardSummary> {
    const data = await this.repository.getWorkspaceData(workspaceId);
    const workspace = data.workspaces.find((item) => item.id === workspaceId);
    if (!workspace) throw new NotFoundException("Workspace no encontrado");
    return buildDashboardSummary(workspace, data, currency, year);
  }

  async getExecutiveHomeSummary(
    workspaceId: string,
    currency: Currency,
    year: number,
    month: string
  ): Promise<ExecutiveHomeSummary> {
    const selectedMonth = normalizeMonth(month);
    if (!selectedMonth) {
      throw new BadRequestException("Mes de inicio invalido");
    }

    const data = await this.repository.getWorkspaceData(workspaceId);
    const workspace = data.workspaces.find((item) => item.id === workspaceId);
    if (!workspace) {
      throw new NotFoundException("Workspace no encontrado");
    }

    const treasury = await this.getTreasurySummary(workspaceId, selectedMonth);
    const dashboard = buildDashboardSummary(workspace, data, currency, year);
    const monthlyReport = buildMonthlyReport(
      workspaceId,
      selectedMonth,
      data.transactions,
      data.budgets,
      data.categories
    );

    const recentMonths = dashboard.monthly.slice(
      Math.max(0, dashboard.monthly.length - 3)
    );
    const recentAverageExpense =
      recentMonths.reduce((total, item) => total + item.expense, 0) /
      Math.max(recentMonths.length, 1);
    const runwayMonths =
      recentAverageExpense > 0
        ? Number(
            (treasury.totals.currentBalance / recentAverageExpense).toFixed(1)
          )
        : null;

    const liquidityByAccount = treasury.accounts
      .filter((item) => item.account.currency === currency)
      .map((item) => ({
        accountId: item.account.id,
        accountName: item.account.name,
        currency: item.account.currency,
        amount: item.calculatedBalance,
        liquidityType: item.account.liquidityType,
        sharePercent:
          treasury.totals.currentBalance > 0
            ? Math.round(
                (item.calculatedBalance / treasury.totals.currentBalance) * 100
              )
            : 0
      }));

    const alerts = [
      ...treasury.alerts.map((alert) => ({
        severity: alert.severity,
        title:
          alert.severity === "warning"
            ? "Caja bajo presión"
            : "Seguimiento de tesorería",
        message: alert.message,
        route: "/tesoreria" as const
      })),
      ...monthlyReport.budgets
        .filter(
          (budget) => budget.actual > budget.planned && budget.planned > 0
        )
        .slice(0, 2)
        .map((budget) => ({
          severity: "warning" as const,
          title: "Presupuesto desviado",
          message: `${budget.category} ya supera lo planificado para ${selectedMonth}.`,
          route: "/planificacion" as const
        }))
    ];

    const goals = data.goals
      .filter(
        (goal) => goal.workspaceId === workspaceId && goal.status === "active"
      )
      .slice(0, 3)
      .map((goal) => ({
        id: goal.id,
        name: goal.name,
        currentAmount: goal.currentAmount,
        targetAmount: goal.targetAmount,
        progressPercent: Math.min(
          100,
          Math.round(
            (goal.currentAmount / Math.max(goal.targetAmount, 1)) * 100
          )
        ),
        monthlyContributionTarget: goal.monthlyContributionTarget,
        etaLabel: this.getGoalEtaLabel(goal),
        currency: goal.currency
      }));

    const insight =
      treasury.totals.monthDelta >= 0
        ? {
            title: "Mes contenido",
            body: `El flujo neto de ${selectedMonth} sigue en positivo y deja margen para reforzar metas o caja preventiva.`
          }
        : {
            title: "Mes con tensión",
            body: `Las salidas del periodo ya superan las entradas. Prioriza revisar Tesorería y Planificación antes de cerrar el mes.`
          };

    return {
      workspace,
      activeCurrency: currency,
      availableCurrencies: dashboard.availableCurrencies,
      year,
      month: selectedMonth,
      heroMetrics: [
        {
          label: "Patrimonio líquido",
          value: formatAmount(treasury.totals.currentBalance, currency),
          detail: "Caja calculada disponible hoy",
          tone: treasury.totals.currentBalance >= 0 ? "positive" : "negative"
        },
        {
          label: "Variación del mes",
          value: formatAmount(treasury.totals.monthDelta, currency),
          detail: selectedMonth,
          tone: treasury.totals.monthDelta >= 0 ? "positive" : "negative"
        },
        {
          label: "Runway estimado",
          value: runwayMonths === null ? "N/D" : `${runwayMonths} meses`,
          detail: "Caja actual / gasto medio reciente"
        },
        {
          label: "Flujo neto",
          value: formatAmount(monthlyReport.saving, currency),
          detail: "Ingresos menos gastos del periodo",
          tone: monthlyReport.saving >= 0 ? "positive" : "negative"
        }
      ],
      liquidityByAccount,
      monthlyCashTrend: dashboard.monthly.map((item) => ({
        month: item.month,
        income: item.income,
        expense: item.expense,
        net: item.saving
      })),
      alerts,
      goals,
      insight,
      runwayMonths
    };
  }

  listTransactions(filter: TransactionFilter): Promise<Transaction[]> {
    return this.repository.listTransactions(filter);
  }

  async getTransactionsWorkspaceSummary(
    filter: TransactionFilter
  ): Promise<TransactionsWorkspaceSummary> {
    const transactions = await this.repository.listTransactions(filter);

    const totals = transactions.reduce(
      (aggregate, transaction) => {
        aggregate.visibleCount += 1;

        if (transaction.type === "income") {
          aggregate.incomeCount += 1;
          aggregate.inflowTotal += transaction.amount;
        } else if (transaction.type === "expense") {
          aggregate.expenseCount += 1;
          aggregate.outflowTotal += transaction.amount;
        } else if (transaction.type === "transfer") {
          aggregate.transferCount += 1;
          aggregate.outflowTotal += transaction.amount;
        }

        if (!transaction.notes?.trim()) {
          aggregate.needsReviewCount += 1;
        }

        return aggregate;
      },
      {
        visibleCount: 0,
        incomeCount: 0,
        expenseCount: 0,
        transferCount: 0,
        inflowTotal: 0,
        outflowTotal: 0,
        netTotal: 0,
        needsReviewCount: 0
      }
    );

    totals.netTotal = totals.inflowTotal - totals.outflowTotal;

    return {
      workspaceId: filter.workspaceId,
      appliedFilters: {
        year: filter.year,
        month: filter.month,
        categoryId: filter.categoryId,
        accountId: filter.accountId,
        search: filter.search,
        type: filter.type
      },
      totals
    };
  }

  createTransaction(
    input: Omit<Transaction, "id" | "createdAt" | "updatedAt">
  ) {
    return this.repository.createTransaction(input);
  }

  updateTransaction(
    workspaceId: string,
    transactionId: string,
    patch: Partial<Transaction>
  ) {
    return this.repository.updateTransaction(workspaceId, transactionId, patch);
  }

  listAccounts(workspaceId: string) {
    return this.repository.listAccounts(workspaceId);
  }

  listRecurringRules(workspaceId: string): Promise<RecurringRule[]> {
    return this.repository.listRecurringRules(workspaceId);
  }

  createRecurringRule(input: Omit<RecurringRule, "id">) {
    return this.repository.createRecurringRule(input);
  }

  executeRecurringRules(
    workspaceId: string,
    month: string
  ): Promise<RecurringRuleExecutionResult> {
    if (!workspaceId || !/^\d{4}-\d{2}$/.test(month)) {
      throw new BadRequestException("Mes invalido para ejecucion recurrente");
    }
    return this.repository.executeRecurringRules(workspaceId, month);
  }

  updateAccount(
    workspaceId: string,
    accountId: string,
    patch: Record<string, unknown>
  ) {
    return this.repository.updateAccount(workspaceId, accountId, patch);
  }

  async updateAccountOpeningBalance(
    workspaceId: string,
    accountId: string,
    openingBalance: number,
    openingBalanceDate: string
  ) {
    if (
      !Number.isFinite(openingBalance) ||
      !normalizeDate(openingBalanceDate)
    ) {
      throw new BadRequestException("Saldo inicial invalido");
    }

    return this.repository.updateAccount(workspaceId, accountId, {
      openingBalance,
      openingBalanceDate: normalizeDate(openingBalanceDate)
    });
  }

  listAccountAdjustments(workspaceId: string, accountId: string) {
    return this.repository.listAccountAdjustments(workspaceId, accountId);
  }

  async createAccountAdjustment(
    input: Omit<AccountAdjustment, "id" | "createdAt">
  ) {
    if (
      !input.workspaceId ||
      !input.accountId ||
      !Number.isFinite(input.amount) ||
      !normalizeDate(input.date) ||
      !input.reason.trim()
    ) {
      throw new BadRequestException("Ajuste de cuenta invalido");
    }

    return this.repository.createAccountAdjustment({
      ...input,
      date: normalizeDate(input.date),
      reason: input.reason.trim(),
      notes: input.notes?.trim() || ""
    });
  }

  async getAccountBalanceSnapshot(
    workspaceId: string,
    accountId: string
  ): Promise<AccountBalanceSnapshot> {
    const data = await this.repository.getWorkspaceData(workspaceId);
    const account = this.getAccountOrThrow(data.accounts, accountId);
    const calculation = this.buildAccountCalculation(data, account);

    return {
      workspaceId,
      accountId,
      openingBalance: calculation.openingBalance,
      openingBalanceDate: calculation.openingBalanceDate,
      trackedTransactionDelta: calculation.trackedTransactionDelta,
      adjustmentDelta: calculation.adjustmentDelta,
      calculatedBalance: calculation.calculatedBalance,
      adjustments: calculation.adjustments
    };
  }

  async getTreasurySummary(
    workspaceId: string,
    month?: string
  ): Promise<TreasurySummary> {
    const selectedMonth = normalizeMonth(month);
    if (!selectedMonth) {
      throw new BadRequestException("Mes de tesoreria invalido");
    }

    const data = await this.repository.getWorkspaceData(workspaceId);
    const workspace = data.workspaces.find((item) => item.id === workspaceId);
    if (!workspace) {
      throw new NotFoundException("Workspace no encontrado");
    }

    const accounts = data.accounts
      .filter((account) => account.workspaceId === workspaceId)
      .map((account) => {
        const calculation = this.buildAccountCalculation(
          data,
          account,
          selectedMonth
        );

        return {
          account,
          calculatedBalance: calculation.calculatedBalance,
          monthInflow: calculation.monthInflow,
          monthOutflow: calculation.monthOutflow,
          monthDelta: calculation.monthDelta,
          adjustmentDelta: calculation.adjustmentDelta,
          trackedTransactionDelta: calculation.trackedTransactionDelta
        } satisfies TreasuryAccountSummary;
      })
      .sort((left, right) => right.calculatedBalance - left.calculatedBalance);

    const totals = accounts.reduce(
      (aggregate, item) => {
        if (item.account.currency !== workspace.baseCurrency) {
          return aggregate;
        }

        aggregate.openingBalance += item.account.openingBalance;
        aggregate.currentBalance += item.calculatedBalance;
        aggregate.monthInflow += item.monthInflow;
        aggregate.monthOutflow += item.monthOutflow;
        aggregate.monthDelta += item.monthDelta;
        return aggregate;
      },
      {
        openingBalance: 0,
        currentBalance: 0,
        monthInflow: 0,
        monthOutflow: 0,
        monthDelta: 0
      }
    );

    const balancesByCurrency = Array.from(
      accounts
        .reduce((buckets, item) => {
          const current = buckets.get(item.account.currency) || {
            currency: item.account.currency,
            amount: 0,
            accountCount: 0
          };
          current.amount += item.calculatedBalance;
          current.accountCount += 1;
          buckets.set(item.account.currency, current);
          return buckets;
        }, new Map<Currency, { currency: Currency; amount: number; accountCount: number }>())
        .values()
    ).sort((left, right) => left.currency.localeCompare(right.currency));

    const alerts = accounts.flatMap((item) => {
      const entries = [];

      if (item.calculatedBalance < 0) {
        entries.push({
          severity: "warning" as const,
          accountId: item.account.id,
          message: `${item.account.name} está en negativo y requiere revisión.`
        });
      }

      if (item.monthDelta < 0 && Math.abs(item.monthDelta) > item.monthInflow) {
        entries.push({
          severity: "info" as const,
          accountId: item.account.id,
          message: `${item.account.name} consume más caja este mes de la que recibe.`
        });
      }

      return entries;
    });

    return {
      workspace,
      month: selectedMonth,
      totals,
      balancesByCurrency,
      accounts,
      alerts
    };
  }

  async getAccountLedgerView(
    workspaceId: string,
    accountId: string,
    month?: string
  ): Promise<AccountLedgerView> {
    const selectedMonth = normalizeMonth(month);
    if (!selectedMonth) {
      throw new BadRequestException("Mes de tesoreria invalido");
    }

    const data = await this.repository.getWorkspaceData(workspaceId);
    const account = this.getAccountOrThrow(data.accounts, accountId);
    const calculation = this.buildAccountCalculation(
      data,
      account,
      selectedMonth
    );

    let runningBalance = calculation.openingBalance;
    const entries: AccountLedgerEntry[] = [
      {
        id: `opening-${account.id}`,
        date: calculation.openingBalanceDate,
        kind: "opening_balance",
        label: "Saldo inicial",
        amount: calculation.openingBalance,
        runningBalance,
        direction: "neutral",
        notes: `Base operativa fijada para ${account.name}`
      }
    ];

    calculation.events.forEach((event) => {
      runningBalance += event.amount;
      entries.push({
        ...event,
        runningBalance
      });
    });

    return {
      workspaceId,
      month: selectedMonth,
      account,
      openingBalance: calculation.openingBalance,
      openingBalanceDate: calculation.openingBalanceDate,
      trackedTransactionDelta: calculation.trackedTransactionDelta,
      adjustmentDelta: calculation.adjustmentDelta,
      currentCalculatedBalance: calculation.calculatedBalance,
      monthInflow: calculation.monthInflow,
      monthOutflow: calculation.monthOutflow,
      monthDelta: calculation.monthDelta,
      entries
    };
  }

  listGoals(workspaceId: string): Promise<Goal[]> {
    return this.repository.listGoals(workspaceId);
  }

  listGoalContributions(workspaceId: string): Promise<GoalContribution[]> {
    return this.repository.listGoalContributions(workspaceId);
  }

  createGoal(input: Omit<Goal, "id">) {
    return this.repository.createGoal(input);
  }

  updateGoal(workspaceId: string, goalId: string, patch: Partial<Goal>) {
    return this.repository.updateGoal(workspaceId, goalId, patch);
  }

  addGoalContribution(input: Omit<GoalContribution, "id" | "createdAt">) {
    return this.repository.addGoalContribution(input);
  }

  applyGoalDistribution(
    workspaceId: string,
    month: string,
    currency: Currency,
    totalAmount: number,
    percentages: Record<string, number>
  ) {
    return this.repository.applyGoalDistribution(
      workspaceId,
      month,
      currency,
      totalAmount,
      percentages
    );
  }

  listBudgets(workspaceId: string, month?: string): Promise<Budget[]> {
    return this.repository.listBudgets(workspaceId, month);
  }

  upsertBudget(input: Omit<Budget, "id"> & { id?: string }) {
    return this.repository.upsertBudget(input);
  }

  async getMonthlyReport(
    workspaceId: string,
    month: string
  ): Promise<MonthlyReport> {
    const data = await this.repository.getWorkspaceData(workspaceId);
    return buildMonthlyReport(
      workspaceId,
      month,
      data.transactions,
      data.budgets,
      data.categories
    );
  }

  async getPlanningSummary(
    workspaceId: string,
    month: string
  ): Promise<PlanningSummary> {
    const selectedMonth = normalizeMonth(month);
    if (!selectedMonth) {
      throw new BadRequestException("Mes de planificacion invalido");
    }

    const data = await this.repository.getWorkspaceData(workspaceId);
    const monthlyReport = buildMonthlyReport(
      workspaceId,
      selectedMonth,
      data.transactions,
      data.budgets,
      data.categories
    );

    const actualExpenses = data.transactions.filter(
      (transaction) =>
        transaction.workspaceId === workspaceId &&
        transaction.date.startsWith(selectedMonth) &&
        transaction.type === "expense"
    );

    const actualByCategory = new Map<string, number>();
    actualExpenses.forEach((transaction) => {
      const key = transaction.categoryId || "uncategorized";
      actualByCategory.set(
        key,
        (actualByCategory.get(key) || 0) + transaction.amount
      );
    });

    const budgetIds = new Set<string>();
    const categories: PlanningSummary["categories"] = monthlyReport.budgets.map(
      (budget) => {
        const category = data.categories.find(
          (item) => item.name === budget.category
        );
        const categoryId = category?.id || budget.category;
        budgetIds.add(categoryId);
        const variance = budget.actual - budget.planned;

        return {
          categoryId,
          categoryName: budget.category,
          planned: budget.planned,
          actual: budget.actual,
          variance,
          projectedClose: Math.max(budget.planned, budget.actual),
          status:
            budget.actual > budget.planned
              ? "over"
              : budget.actual === 0 || budget.actual < budget.planned
                ? "on_track"
                : "on_track"
        };
      }
    );

    actualByCategory.forEach((actual, categoryId) => {
      if (budgetIds.has(categoryId)) {
        return;
      }

      const category = data.categories.find((item) => item.id === categoryId);
      categories.push({
        categoryId,
        categoryName: category?.name || "Sin categoría",
        planned: 0,
        actual,
        variance: actual,
        projectedClose: actual,
        status: "unplanned"
      });
    });

    categories.sort((left, right) => right.actual - left.actual);

    const plannedTotal = categories.reduce(
      (total, category) => total + category.planned,
      0
    );
    const actualTotal = categories.reduce(
      (total, category) => total + category.actual,
      0
    );
    const projectedClosingExpense = categories.reduce(
      (total, category) => total + category.projectedClose,
      0
    );

    return {
      workspaceId,
      month: selectedMonth,
      totals: {
        income: monthlyReport.income,
        plannedTotal,
        actualTotal,
        remainingBudget: plannedTotal - actualTotal,
        projectedClosingExpense,
        projectedNet: monthlyReport.income - projectedClosingExpense
      },
      categories
    };
  }

  async getAnnualReport(
    workspaceId: string,
    year: number
  ): Promise<AnnualReport> {
    const data = await this.repository.getWorkspaceData(workspaceId);
    return buildAnnualReport(
      workspaceId,
      year,
      data.transactions,
      data.budgets,
      data.categories
    );
  }

  async previewTransactionImport(
    workspaceId: string,
    input: TransactionImportRequest
  ): Promise<TransactionImportPreview> {
    return this.parseTransactionImport(workspaceId, input);
  }

  async executeTransactionImport(
    workspaceId: string,
    input: TransactionImportRequest
  ): Promise<TransactionImportExecutionResult> {
    const preview = await this.parseTransactionImport(workspaceId, input);

    const createdTransactions: Transaction[] = [];
    for (const row of preview.validRows) {
      const created = await this.repository.createTransaction({
        workspaceId,
        date: row.date,
        description: row.description,
        amount: row.amount,
        currency: row.currency,
        type: row.type,
        categoryId: row.categoryId,
        fromAccountId: row.fromAccountId,
        toAccountId: row.toAccountId,
        ownerUserId: row.ownerUserId,
        notes:
          row.notes ||
          `Imported from ${preview.filename} (row ${row.rowNumber.toString()}).`
      });
      createdTransactions.push(created);
    }

    const importBatch: ImportBatch = {
      id: randomUUID(),
      workspaceId,
      source: this.resolveImportSource(preview.filename, input.source),
      importedAt: new Date().toISOString(),
      rows: createdTransactions.length
    };

    const updatedWorkspaceData =
      await this.repository.getWorkspaceData(workspaceId);
    updatedWorkspaceData.imports.push(importBatch);
    await this.repository.importWorkspaceData(
      workspaceId,
      updatedWorkspaceData
    );

    return {
      workspaceId,
      filename: preview.filename,
      rows: preview.rows,
      createdCount: createdTransactions.length,
      duplicateCount: preview.duplicates.length,
      errorCount: preview.errors.length,
      createdTransactions,
      duplicates: preview.duplicates,
      errors: preview.errors,
      importBatch,
      status: "imported",
      message: `Importacion completada: ${createdTransactions.length.toString()} movimientos creados.`
    };
  }

  async bootstrapPostgresFromGoogleSheets(
    userId: string,
    workspaceId?: string,
    options: {
      sourceRepository?: FinanceRepository;
      targetRepository?: FinanceRepository;
    } = {}
  ): Promise<GoogleSheetsBootstrapResult> {
    let sourceRepository = options.sourceRepository;
    let targetRepository = options.targetRepository;

    try {
      sourceRepository ||= new GoogleSheetsFinanceRepository();
      targetRepository ||= new PostgresFinanceRepository();
    } catch (error) {
      if (
        error instanceof GoogleSheetsConfigurationError ||
        error instanceof PostgresConfigurationError
      ) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }

    const sourceSession = await sourceRepository.getSession(userId);
    const workspaceIds = workspaceId
      ? [workspaceId]
      : sourceSession.workspaces.map((workspace) => workspace.id);

    if (!workspaceIds.length) {
      throw new BadRequestException(
        "No hay workspaces disponibles para bootstrap desde Google Sheets."
      );
    }

    const imported: GoogleSheetsBootstrapResult["imported"] = [];

    for (const currentWorkspaceId of workspaceIds) {
      const workspaceData =
        await sourceRepository.getWorkspaceData(currentWorkspaceId);
      await targetRepository.importWorkspaceData(
        currentWorkspaceId,
        workspaceData
      );
      imported.push({
        workspaceId: currentWorkspaceId,
        transactionCount: workspaceData.transactions.length,
        accountCount: workspaceData.accounts.length,
        budgetCount: workspaceData.budgets.length,
        goalCount: workspaceData.goals.length
      });
    }

    return {
      source: "google-sheets",
      target: "postgres",
      workspacesImported: imported.length,
      imported,
      status: "bootstrap-complete",
      message: `Bootstrap completado sobre ${imported.length.toString()} workspace(s).`
    };
  }

  private getAccountOrThrow(accounts: Account[], accountId: string) {
    const account = accounts.find((item) => item.id === accountId);

    if (!account) {
      throw new NotFoundException("Cuenta no encontrada");
    }

    return account;
  }

  private getGoalEtaLabel(goal: {
    currentAmount: number;
    targetAmount: number;
    monthlyContributionTarget: number;
  }) {
    const remaining = goal.targetAmount - goal.currentAmount;
    if (remaining <= 0) {
      return "Meta alcanzada";
    }
    if (!goal.monthlyContributionTarget) {
      return "Sin ritmo definido";
    }
    const months = Math.ceil(remaining / goal.monthlyContributionTarget);
    return months < 12
      ? `En ~${months} meses`
      : `En ~${Math.ceil(months / 12)} años`;
  }

  private getTransactionImpact(transaction: Transaction, account: Account) {
    if (transaction.currency !== account.currency) {
      return null;
    }

    if (transaction.type === "transfer") {
      if (transaction.fromAccountId === account.id) {
        return { amount: -transaction.amount, direction: "outflow" as const };
      }
      if (transaction.toAccountId === account.id) {
        return { amount: transaction.amount, direction: "inflow" as const };
      }
      return null;
    }

    if (transaction.type === "income") {
      if (transaction.toAccountId === account.id) {
        return { amount: transaction.amount, direction: "inflow" as const };
      }
      if (
        !transaction.toAccountId &&
        transaction.fromAccountId === account.id
      ) {
        return { amount: transaction.amount, direction: "inflow" as const };
      }
      return null;
    }

    if (
      transaction.type === "expense" ||
      transaction.type === "saving_contribution" ||
      transaction.type === "adjustment"
    ) {
      if (transaction.fromAccountId === account.id) {
        return { amount: -transaction.amount, direction: "outflow" as const };
      }
      if (
        !transaction.fromAccountId &&
        transaction.toAccountId === account.id
      ) {
        return { amount: -transaction.amount, direction: "outflow" as const };
      }
    }

    return null;
  }

  private buildAccountCalculation(
    data: WorkspaceData,
    account: Account,
    month = defaultTreasuryMonth
  ) {
    const openingBalanceDate = normalizeDate(account.openingBalanceDate);
    const monthPrefix = normalizeMonth(month);
    const accountsById = new Map(data.accounts.map((item) => [item.id, item]));

    const events: Array<Omit<AccountLedgerEntry, "runningBalance">> = [];
    let trackedTransactionDelta = 0;
    let adjustmentDelta = 0;
    let monthInflow = 0;
    let monthOutflow = 0;

    data.transactions
      .filter(
        (transaction) =>
          transaction.workspaceId === account.workspaceId &&
          normalizeDate(transaction.date) >= openingBalanceDate
      )
      .sort((left, right) =>
        normalizeDate(left.date).localeCompare(normalizeDate(right.date))
      )
      .forEach((transaction) => {
        const impact = this.getTransactionImpact(transaction, account);
        if (!impact) {
          return;
        }

        trackedTransactionDelta += impact.amount;

        if (normalizeDate(transaction.date).startsWith(monthPrefix)) {
          if (impact.amount >= 0) {
            monthInflow += impact.amount;
          } else {
            monthOutflow += Math.abs(impact.amount);
          }
        }

        const counterpartyId =
          transaction.fromAccountId === account.id
            ? transaction.toAccountId
            : transaction.fromAccountId;
        const counterpartyName = counterpartyId
          ? accountsById.get(counterpartyId)?.name
          : undefined;

        events.push({
          id: transaction.id,
          date: normalizeDate(transaction.date),
          kind: "transaction",
          label: transaction.description,
          amount: impact.amount,
          direction: impact.direction,
          transactionType: transaction.type,
          counterpartyAccountName: counterpartyName,
          notes: transaction.notes
        });
      });

    const adjustments = data.accountAdjustments
      .filter(
        (adjustment) =>
          adjustment.workspaceId === account.workspaceId &&
          adjustment.accountId === account.id &&
          normalizeDate(adjustment.date) >= openingBalanceDate
      )
      .sort((left, right) =>
        normalizeDate(left.date).localeCompare(normalizeDate(right.date))
      );

    adjustments.forEach((adjustment) => {
      adjustmentDelta += adjustment.amount;

      if (normalizeDate(adjustment.date).startsWith(monthPrefix)) {
        if (adjustment.amount >= 0) {
          monthInflow += adjustment.amount;
        } else {
          monthOutflow += Math.abs(adjustment.amount);
        }
      }

      events.push({
        id: adjustment.id,
        date: normalizeDate(adjustment.date),
        kind: "adjustment",
        label: adjustment.reason,
        amount: adjustment.amount,
        direction:
          adjustment.amount > 0
            ? "inflow"
            : adjustment.amount < 0
              ? "outflow"
              : "neutral",
        notes: adjustment.notes
      });
    });

    events.sort(sortLedgerEntries);

    return {
      openingBalance: account.openingBalance,
      openingBalanceDate,
      trackedTransactionDelta,
      adjustmentDelta,
      calculatedBalance:
        account.openingBalance + trackedTransactionDelta + adjustmentDelta,
      monthInflow,
      monthOutflow,
      monthDelta: monthInflow - monthOutflow,
      adjustments,
      events
    };
  }

  private async parseTransactionImport(
    workspaceId: string,
    input: TransactionImportRequest
  ): Promise<TransactionImportPreview> {
    const { filename, rows } = this.resolveImportRows(input);
    const headerRow = rows[0] || [];
    const mappedHeaders = headerRow.map(
      (header) => headerAliases[normalizeHeader(String(header))] || null
    );
    const hasMappedHeaders = mappedHeaders.filter(Boolean).length >= 2;
    const existingTransactions = await this.repository.listTransactions({
      workspaceId
    });
    const [categories, accounts] = await Promise.all([
      this.repository.listCategories(workspaceId),
      this.repository.listAccounts(workspaceId)
    ]);
    const categoriesByName = new Map(
      categories.map((category) => [
        normalizeHeader(category.name),
        category.id
      ])
    );
    const accountsByName = new Map(
      accounts.map((account) => [normalizeHeader(account.name), account.id])
    );
    const existingKeys = new Set(
      existingTransactions.map((transaction) =>
        [
          transaction.date,
          transaction.description.trim().toLowerCase(),
          transaction.amount.toFixed(2),
          transaction.type
        ].join("|")
      )
    );

    const validRows: TransactionImportCandidate[] = [];
    const duplicates: TransactionImportCandidate[] = [];
    const errors: TransactionImportError[] = [];

    const dataRows = hasMappedHeaders ? rows.slice(1) : rows;

    for (const [index, row] of dataRows.entries()) {
      const rowNumber = hasMappedHeaders ? index + 2 : index + 1;
      const candidate: Partial<TransactionImportCandidate> = {};

      if (hasMappedHeaders) {
        mappedHeaders.forEach((mappedHeader, cellIndex) => {
          if (!mappedHeader) return;
          const value = String(row[cellIndex] ?? "").trim();
          if (value === "") return;

          if (mappedHeader === "amount") {
            candidate.amount = normalizeAmount(value);
            return;
          }

          if (mappedHeader === "date") {
            candidate.date = normalizeDate(value);
            return;
          }

          if (mappedHeader === "currency") {
            candidate.currency =
              value.toUpperCase() as TransactionImportCandidate["currency"];
            return;
          }

          if (mappedHeader === "type") {
            candidate.type = normalizeTransactionType(value);
            return;
          }

          if (mappedHeader === "categoryId") {
            candidate.categoryId =
              categoriesByName.get(normalizeHeader(value)) || value;
            return;
          }

          if (mappedHeader === "fromAccountId") {
            candidate.fromAccountId =
              accountsByName.get(normalizeHeader(value)) || value;
            return;
          }

          if (mappedHeader === "toAccountId") {
            candidate.toAccountId =
              accountsByName.get(normalizeHeader(value)) || value;
            return;
          }

          candidate[mappedHeader] = value as never;
        });
      } else {
        const date = String(row[0] ?? "").trim();
        const description = String(row[1] ?? "").trim();
        const amountRaw = String(row[2] ?? "").trim();
        const typeOrCategory = String(row[3] ?? "").trim();
        const fromAccount = String(row[4] ?? "").trim();
        const toAccount = String(row[5] ?? "").trim();

        candidate.date = normalizeDate(date);
        candidate.description = description;
        candidate.amount = normalizeAmount(amountRaw);
        candidate.currency = "EUR";
        candidate.categoryId =
          categoriesByName.get(normalizeHeader(typeOrCategory)) || undefined;
        candidate.fromAccountId =
          accountsByName.get(normalizeHeader(fromAccount)) || fromAccount;
        candidate.toAccountId =
          accountsByName.get(normalizeHeader(toAccount)) || toAccount;

        if (candidate.toAccountId) {
          candidate.type = "transfer";
        } else {
          const inferredType = normalizeTransactionType(typeOrCategory);
          if (transactionTypeSet.has(inferredType)) {
            candidate.type = inferredType;
          } else if (
            ["nomina", "sueldo", "salary", "ingreso"].some((term) =>
              normalizeHeader(`${description} ${typeOrCategory}`).includes(term)
            )
          ) {
            candidate.type = "income";
          } else {
            candidate.type = "expense";
          }
        }
      }

      candidate.currency = candidate.currency || "EUR";

      if (
        !candidate.date ||
        !candidate.description ||
        !Number.isFinite(candidate.amount) ||
        !candidate.type
      ) {
        errors.push({
          rowNumber,
          message: "Faltan campos obligatorios o contienen valores invalidos."
        });
        continue;
      }

      if (!transactionTypeSet.has(candidate.type)) {
        errors.push({
          rowNumber,
          message: "El tipo de movimiento no es valido."
        });
        continue;
      }

      const normalizedCandidate = candidate as TransactionImportCandidate;
      normalizedCandidate.rowNumber = rowNumber;
      const dedupeKey = [
        normalizedCandidate.date,
        normalizedCandidate.description.trim().toLowerCase(),
        normalizedCandidate.amount.toFixed(2),
        normalizedCandidate.type
      ].join("|");

      if (existingKeys.has(dedupeKey)) {
        duplicates.push(normalizedCandidate);
        continue;
      }

      validRows.push(normalizedCandidate);
    }

    return {
      workspaceId,
      filename,
      rows: hasMappedHeaders ? Math.max(0, rows.length - 1) : rows.length,
      validRows,
      duplicates,
      errors,
      duplicatesDetected: duplicates.length,
      status: "preview-ready",
      message: "Preview generada con parser real."
    };
  }

  private resolveImportRows(input: TransactionImportRequest) {
    if (input.pastedText?.trim()) {
      const normalized = input.pastedText
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .trim();
      if (!normalized) {
        throw new BadRequestException("No hay contenido pegado para importar.");
      }

      const lines = normalized
        .split("\n")
        .map((line) => line.trimEnd())
        .filter((line) => line.trim().length > 0);
      const delimiter = detectDelimiter(lines);
      return {
        filename: input.filename?.trim() || "pasted-table.txt",
        rows: lines.map((line) => parseDelimitedLine(line, delimiter))
      };
    }

    if (!input.filename || !input.contentBase64) {
      throw new BadRequestException(
        "La importacion requiere un fichero o texto pegado."
      );
    }

    const workbook = XLSX.read(Buffer.from(input.contentBase64, "base64"), {
      type: "buffer"
    });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    return {
      filename: input.filename,
      rows: XLSX.utils.sheet_to_json<string[]>(firstSheet, {
        header: 1,
        raw: false,
        defval: ""
      })
    };
  }

  private resolveImportSource(
    filename: string,
    source?: TransactionImportRequest["source"]
  ): ImportBatch["source"] {
    if (source === "pasted") {
      return "pasted";
    }
    return filename.toLowerCase().endsWith(".xlsx") ? "xlsx" : "csv";
  }

  reviewWorkspaceBackupImport(
    workspaceId: string,
    backup: WorkspaceData
  ): WorkspaceBackupReview {
    const warnings: string[] = [];
    const backupWorkspace = backup.workspaces.filter(
      (item) => item.id === workspaceId
    );

    if (backup.workspaces.length !== 1) {
      warnings.push("El backup debe contener exactamente un workspace.");
    }

    if (backupWorkspace.length !== 1) {
      warnings.push(
        "El workspace del backup no coincide con el workspace objetivo."
      );
    }

    return {
      workspaceId,
      valid: warnings.length === 0,
      warnings,
      counts: {
        users: backup.users.length,
        memberships: backup.memberships.length,
        invitations: backup.invitations.length,
        categories: backup.categories.length,
        accounts: backup.accounts.length,
        accountAdjustments: backup.accountAdjustments.length,
        transactions: backup.transactions.length,
        goals: backup.goals.length,
        goalContributions: backup.goalContributions.length,
        budgets: backup.budgets.length,
        recurringRules: backup.recurringRules.length,
        snapshots: backup.snapshots.length,
        imports: backup.imports.length,
        auditLog: backup.auditLog.length
      }
    };
  }

  async importWorkspaceBackupData(workspaceId: string, backup: WorkspaceData) {
    const review = this.reviewWorkspaceBackupImport(workspaceId, backup);
    if (!review.valid) {
      throw new NotFoundException("Backup no valido para este workspace");
    }
    return this.repository.importWorkspaceData(workspaceId, backup);
  }

  getWorkspaceData(workspaceId: string): Promise<WorkspaceData> {
    return this.repository.getWorkspaceData(workspaceId);
  }

  getProviderStatus() {
    const provider = env.dataProvider;

    if (provider === "google-sheets") {
      return {
        provider,
        ready: Boolean(
          env.googleSpreadsheetId &&
          env.googleServiceAccountEmail &&
          env.googlePrivateKey
        ),
        checks: {
          spreadsheetId: Boolean(env.googleSpreadsheetId),
          serviceAccountEmail: Boolean(env.googleServiceAccountEmail),
          privateKey: Boolean(env.googlePrivateKey)
        }
      };
    }

    if (provider === "postgres") {
      return {
        provider,
        ready: Boolean(env.postgresDatabaseUrl),
        checks: {
          databaseUrl: Boolean(env.postgresDatabaseUrl)
        }
      };
    }

    return {
      provider,
      ready: true,
      checks: {
        dataFile: Boolean(env.dataFile)
      }
    };
  }
}
