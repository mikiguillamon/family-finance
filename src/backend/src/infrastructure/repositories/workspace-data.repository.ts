import { NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import {
  Account,
  AccountAdjustment,
  Budget,
  Category,
  FinanceRepository,
  Goal,
  GoalContribution,
  RecurringRule,
  RecurringRuleExecutionResult,
  SessionPayload,
  Transaction,
  TransactionFilter,
  Workspace,
  WorkspaceData,
  WorkspaceInvitation
} from "@family-finance/domain";

export abstract class WorkspaceDataRepository implements FinanceRepository {
  protected abstract loadData(): Promise<WorkspaceData>;
  protected abstract persistData(data: WorkspaceData): Promise<void>;

  private normalizeAccount(account: Account): Account {
    const openingBalance =
      typeof account.openingBalance === "number"
        ? account.openingBalance
        : account.currentBalance;
    const openingBalanceDate =
      typeof account.openingBalanceDate === "string" &&
      account.openingBalanceDate
        ? account.openingBalanceDate
        : new Date().toISOString().slice(0, 10);

    return {
      ...account,
      openingBalance,
      openingBalanceDate
    };
  }

  private replaceScopedCollection<T extends { workspaceId: string }>(
    current: T[],
    workspaceId: string,
    incoming: T[]
  ) {
    return current
      .filter((item) => item.workspaceId !== workspaceId)
      .concat(incoming.filter((item) => item.workspaceId === workspaceId));
  }

  async getSession(userId: string): Promise<SessionPayload> {
    const data = await this.loadData();
    const user = data.users.find((item) => item.id === userId) || data.users[0];
    const memberships = data.memberships.filter(
      (item) => item.userId === user.id
    );
    const workspaces = data.workspaces.filter((workspace) =>
      memberships.some((membership) => membership.workspaceId === workspace.id)
    );
    return {
      user,
      memberships,
      workspaces,
      activeWorkspaceId: workspaces[0]?.id || ""
    };
  }

  async listWorkspaces(userId: string): Promise<Workspace[]> {
    const session = await this.getSession(userId);
    return session.workspaces;
  }

  async createWorkspace(name: string, ownerUserId: string): Promise<Workspace> {
    const data = await this.loadData();
    const workspace: Workspace = {
      id: randomUUID(),
      name,
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      baseCurrency: "EUR",
      timezone: "Europe/Madrid"
    };
    data.workspaces.push(workspace);
    data.memberships.push({
      id: randomUUID(),
      workspaceId: workspace.id,
      userId: ownerUserId,
      role: "owner"
    });
    await this.persistData(data);
    return workspace;
  }

  async inviteMember(
    workspaceId: string,
    email: string
  ): Promise<WorkspaceInvitation> {
    const data = await this.loadData();
    const invitation: WorkspaceInvitation = {
      id: randomUUID(),
      workspaceId,
      email,
      role: "member",
      status: "pending",
      createdAt: new Date().toISOString()
    };
    data.invitations.push(invitation);
    await this.persistData(data);
    return invitation;
  }

  async listCategories(workspaceId: string) {
    const data = await this.loadData();
    return data.categories.filter((item) => item.workspaceId === workspaceId);
  }

  async createCategory(input: Omit<Category, "id">) {
    const data = await this.loadData();
    const category: Category = {
      ...input,
      id: randomUUID()
    };
    data.categories.push(category);
    await this.persistData(data);
    return category;
  }

  async listRecurringRules(workspaceId: string) {
    const data = await this.loadData();
    return data.recurringRules.filter(
      (item) => item.workspaceId === workspaceId
    );
  }

  async createRecurringRule(input: Omit<RecurringRule, "id">) {
    const data = await this.loadData();
    const recurringRule: RecurringRule = {
      ...input,
      id: randomUUID(),
      appliedMonths: input.appliedMonths || []
    };
    data.recurringRules.push(recurringRule);
    await this.persistData(data);
    return recurringRule;
  }

  async executeRecurringRules(
    workspaceId: string,
    month: string
  ): Promise<RecurringRuleExecutionResult> {
    const data = await this.loadData();
    const scopedRules = data.recurringRules.filter(
      (item) => item.workspaceId === workspaceId && item.cadence === "monthly"
    );
    const createdTransactions: Transaction[] = [];
    const createdRuleIds: string[] = [];
    const skippedRuleIds: string[] = [];

    scopedRules.forEach((rule) => {
      rule.appliedMonths = rule.appliedMonths || [];

      if (rule.appliedMonths.includes(month)) {
        skippedRuleIds.push(rule.id);
        return;
      }

      const transaction: Transaction = {
        id: randomUUID(),
        workspaceId,
        date: `${month}-01`,
        description: rule.name,
        amount: rule.amount,
        currency: rule.currency,
        type: rule.type,
        categoryId: rule.categoryId,
        notes: `Generated from recurring rule ${rule.id} for ${month}.`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      data.transactions.push(transaction);
      rule.appliedMonths.push(month);
      createdTransactions.push(transaction);
      createdRuleIds.push(rule.id);
    });

    await this.persistData(data);

    return {
      workspaceId,
      month,
      createdCount: createdTransactions.length,
      skippedCount: skippedRuleIds.length,
      createdRuleIds,
      skippedRuleIds,
      createdTransactions
    };
  }

  async listAccounts(workspaceId: string) {
    const data = await this.loadData();
    data.accountAdjustments ||= [];
    return data.accounts
      .filter((item) => item.workspaceId === workspaceId)
      .map((account) => this.normalizeAccount(account));
  }

  async updateAccount(
    workspaceId: string,
    accountId: string,
    patch: Partial<Account>
  ) {
    const data = await this.loadData();
    data.accountAdjustments ||= [];
    const account = data.accounts.find(
      (item) => item.workspaceId === workspaceId && item.id === accountId
    );
    if (!account) throw new NotFoundException("Cuenta no encontrada");
    Object.assign(account, patch);
    await this.persistData(data);
    return this.normalizeAccount(account);
  }

  async listAccountAdjustments(workspaceId: string, accountId: string) {
    const data = await this.loadData();
    data.accountAdjustments ||= [];
    return data.accountAdjustments
      .filter(
        (item) =>
          item.workspaceId === workspaceId && item.accountId === accountId
      )
      .sort((left, right) => right.date.localeCompare(left.date));
  }

  async createAccountAdjustment(
    input: Omit<AccountAdjustment, "id" | "createdAt">
  ) {
    const data = await this.loadData();
    data.accountAdjustments ||= [];
    const adjustment: AccountAdjustment = {
      ...input,
      id: randomUUID(),
      createdAt: new Date().toISOString()
    };
    data.accountAdjustments.push(adjustment);
    await this.persistData(data);
    return adjustment;
  }

  async listTransactions(filter: TransactionFilter) {
    const searchTerm = filter.search?.trim().toLowerCase();
    const data = await this.loadData();
    return data.transactions
      .filter((transaction) => transaction.workspaceId === filter.workspaceId)
      .filter((transaction) =>
        filter.year
          ? new Date(transaction.date).getFullYear() === filter.year
          : true
      )
      .filter((transaction) =>
        filter.month ? transaction.date.startsWith(filter.month) : true
      )
      .filter((transaction) =>
        filter.type ? transaction.type === filter.type : true
      )
      .filter((transaction) =>
        filter.categoryId ? transaction.categoryId === filter.categoryId : true
      )
      .filter((transaction) =>
        filter.accountId
          ? transaction.fromAccountId === filter.accountId ||
            transaction.toAccountId === filter.accountId
          : true
      )
      .filter((transaction) =>
        searchTerm
          ? `${transaction.description} ${transaction.notes || ""}`
              .toLowerCase()
              .includes(searchTerm)
          : true
      )
      .sort((left, right) => right.date.localeCompare(left.date));
  }

  async createTransaction(
    input: Omit<Transaction, "id" | "createdAt" | "updatedAt">
  ) {
    const data = await this.loadData();
    const transaction: Transaction = {
      ...input,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    data.transactions.push(transaction);
    await this.persistData(data);
    return transaction;
  }

  async updateTransaction(
    workspaceId: string,
    transactionId: string,
    patch: Partial<Transaction>
  ) {
    const data = await this.loadData();
    const transaction = data.transactions.find(
      (item) => item.workspaceId === workspaceId && item.id === transactionId
    );
    if (!transaction) throw new NotFoundException("Movimiento no encontrado");
    Object.assign(transaction, patch, { updatedAt: new Date().toISOString() });
    await this.persistData(data);
    return transaction;
  }

  async listGoals(workspaceId: string) {
    const data = await this.loadData();
    return data.goals.filter((item) => item.workspaceId === workspaceId);
  }

  async listGoalContributions(workspaceId: string) {
    const data = await this.loadData();
    return data.goalContributions
      .filter((item) => item.workspaceId === workspaceId)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  async createGoal(input: Omit<Goal, "id">) {
    const data = await this.loadData();
    const goal: Goal = { ...input, id: randomUUID() };
    data.goals.push(goal);
    await this.persistData(data);
    return goal;
  }

  async updateGoal(workspaceId: string, goalId: string, patch: Partial<Goal>) {
    const data = await this.loadData();
    const goal = data.goals.find(
      (item) => item.workspaceId === workspaceId && item.id === goalId
    );
    if (!goal) throw new NotFoundException("Meta no encontrada");
    Object.assign(goal, patch);
    await this.persistData(data);
    return goal;
  }

  async addGoalContribution(input: Omit<GoalContribution, "id" | "createdAt">) {
    const data = await this.loadData();
    const contribution: GoalContribution = {
      ...input,
      id: randomUUID(),
      createdAt: new Date().toISOString()
    };
    data.goalContributions.push(contribution);
    const goal = data.goals.find(
      (item) =>
        item.id === input.goalId && item.workspaceId === input.workspaceId
    );
    if (goal) {
      goal.currentAmount += input.amount;
    }
    await this.persistData(data);
    return contribution;
  }

  async applyGoalDistribution(
    workspaceId: string,
    month: string,
    currency: Goal["currency"],
    totalAmount: number,
    percentages: Record<string, number>
  ) {
    const data = await this.loadData();
    const goals = data.goals.filter(
      (goal) => goal.workspaceId === workspaceId && goal.currency === currency
    );
    const contributions: GoalContribution[] = [];
    goals.forEach((goal) => {
      const pct = percentages[goal.id] || 0;
      const amount = Math.round((totalAmount * pct) / 100);
      if (!amount) return;
      goal.currentAmount += amount;
      contributions.push({
        id: randomUUID(),
        goalId: goal.id,
        workspaceId,
        month,
        amount,
        createdAt: new Date().toISOString()
      });
    });
    data.goalContributions.push(...contributions);
    await this.persistData(data);
    return contributions;
  }

  async listBudgets(workspaceId: string, month?: string) {
    const data = await this.loadData();
    return data.budgets.filter(
      (item) =>
        item.workspaceId === workspaceId &&
        (month ? item.month === month : true)
    );
  }

  async upsertBudget(input: Omit<Budget, "id"> & { id?: string }) {
    const data = await this.loadData();
    if (input.id) {
      const existing = data.budgets.find(
        (item) => item.id === input.id && item.workspaceId === input.workspaceId
      );
      if (!existing) throw new NotFoundException("Presupuesto no encontrado");
      Object.assign(existing, input);
      await this.persistData(data);
      return existing;
    }
    const budget: Budget = { ...input, id: randomUUID() };
    data.budgets.push(budget);
    await this.persistData(data);
    return budget;
  }

  async importWorkspaceData(
    workspaceId: string,
    backup: WorkspaceData
  ): Promise<WorkspaceData> {
    const data = await this.loadData();
    data.accountAdjustments ||= [];
    backup.accountAdjustments ||= [];
    const workspace = backup.workspaces.find((item) => item.id === workspaceId);

    if (!workspace) {
      throw new NotFoundException("Workspace del backup no encontrado");
    }

    const mergedUsers = [...data.users];
    for (const user of backup.users) {
      const existingIndex = mergedUsers.findIndex(
        (item) => item.id === user.id
      );
      if (existingIndex >= 0) {
        mergedUsers[existingIndex] = user;
      } else {
        mergedUsers.push(user);
      }
    }

    data.users = mergedUsers;
    data.workspaces = data.workspaces
      .filter((item) => item.id !== workspaceId)
      .concat(workspace);
    data.memberships = this.replaceScopedCollection(
      data.memberships,
      workspaceId,
      backup.memberships
    );
    data.invitations = this.replaceScopedCollection(
      data.invitations,
      workspaceId,
      backup.invitations
    );
    data.categories = this.replaceScopedCollection(
      data.categories,
      workspaceId,
      backup.categories
    );
    data.accounts = this.replaceScopedCollection(
      data.accounts,
      workspaceId,
      backup.accounts
    );
    data.accountAdjustments = this.replaceScopedCollection(
      data.accountAdjustments,
      workspaceId,
      backup.accountAdjustments
    );
    data.transactions = this.replaceScopedCollection(
      data.transactions,
      workspaceId,
      backup.transactions
    );
    data.goals = this.replaceScopedCollection(
      data.goals,
      workspaceId,
      backup.goals
    );
    data.goalContributions = this.replaceScopedCollection(
      data.goalContributions,
      workspaceId,
      backup.goalContributions
    );
    data.budgets = this.replaceScopedCollection(
      data.budgets,
      workspaceId,
      backup.budgets
    );
    data.recurringRules = this.replaceScopedCollection(
      data.recurringRules,
      workspaceId,
      backup.recurringRules
    );
    data.snapshots = this.replaceScopedCollection(
      data.snapshots,
      workspaceId,
      backup.snapshots
    );
    data.imports = this.replaceScopedCollection(
      data.imports,
      workspaceId,
      backup.imports
    );
    data.auditLog = this.replaceScopedCollection(
      data.auditLog,
      workspaceId,
      backup.auditLog
    );
    data.fxRates = { ...data.fxRates, ...backup.fxRates };

    await this.persistData(data);
    return this.getWorkspaceData(workspaceId);
  }

  async getWorkspaceData(workspaceId: string): Promise<WorkspaceData> {
    const data = await this.loadData();
    data.accountAdjustments ||= [];
    return {
      ...data,
      memberships: data.memberships.filter(
        (item) => item.workspaceId === workspaceId
      ),
      workspaces: data.workspaces.filter((item) => item.id === workspaceId),
      invitations: data.invitations.filter(
        (item) => item.workspaceId === workspaceId
      ),
      categories: data.categories.filter(
        (item) => item.workspaceId === workspaceId
      ),
      accounts: data.accounts
        .filter((item) => item.workspaceId === workspaceId)
        .map((account) => this.normalizeAccount(account)),
      accountAdjustments: data.accountAdjustments.filter(
        (item) => item.workspaceId === workspaceId
      ),
      transactions: data.transactions.filter(
        (item) => item.workspaceId === workspaceId
      ),
      goals: data.goals.filter((item) => item.workspaceId === workspaceId),
      goalContributions: data.goalContributions.filter(
        (item) => item.workspaceId === workspaceId
      ),
      budgets: data.budgets.filter((item) => item.workspaceId === workspaceId),
      recurringRules: data.recurringRules.filter(
        (item) => item.workspaceId === workspaceId
      ),
      snapshots: data.snapshots.filter(
        (item) => item.workspaceId === workspaceId
      ),
      imports: data.imports.filter((item) => item.workspaceId === workspaceId),
      auditLog: data.auditLog.filter((item) => item.workspaceId === workspaceId)
    };
  }
}
