import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import {
  AnnualReport,
  Budget,
  Category,
  Currency,
  DashboardSummary,
  FinanceRepository,
  GoogleSheetsBootstrapResult,
  Goal,
  GoalContribution,
  ImportBatch,
  MonthlyReport,
  RecurringRule,
  RecurringRuleExecutionResult,
  SessionPayload,
  Transaction,
  TransactionImportExecutionResult,
  TransactionFilter,
  TransactionImportCandidate,
  TransactionImportError,
  TransactionImportPreview,
  TransactionType,
  Workspace,
  WorkspaceBackupReview,
  WorkspaceData
} from "@family-finance/domain";
import {
  buildAnnualReport,
  buildDashboardSummary,
  buildMonthlyReport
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

function parseDelimitedLine(line: string, delimiter: string) {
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
  return ",";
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

  listTransactions(filter: TransactionFilter): Promise<Transaction[]> {
    return this.repository.listTransactions(filter);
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

  private async parseTransactionImport(
    workspaceId: string,
    input: TransactionImportRequest
  ): Promise<TransactionImportPreview> {
    const { filename, rows } = this.resolveImportRows(input);
    const headerRow = rows[0] || [];
    const mappedHeaders = headerRow.map(
      (header) => headerAliases[normalizeHeader(String(header))] || null
    );
    const existingTransactions = await this.repository.listTransactions({
      workspaceId
    });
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

    for (const [index, row] of rows.slice(1).entries()) {
      const rowNumber = index + 2;
      const candidate: Partial<TransactionImportCandidate> = {};

      mappedHeaders.forEach((mappedHeader, cellIndex) => {
        if (!mappedHeader) return;
        const value = String(row[cellIndex] ?? "").trim();
        if (value === "") return;

        if (mappedHeader === "amount") {
          candidate.amount = Number(value.replace(",", "."));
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
          candidate.type = value as TransactionType;
          return;
        }

        candidate[mappedHeader] = value as never;
      });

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
      rows: Math.max(0, rows.length - 1),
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
