import {
  Account,
  AnnualReport,
  Budget,
  Category,
  Currency,
  DashboardSummary,
  Goal,
  MonthlyReport,
  Transaction,
  Workspace,
  WorkspaceData
} from "@family-finance/domain";

const MONTHS = [
  "2026-01",
  "2026-02",
  "2026-03",
  "2026-04",
  "2026-05",
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
  "2026-11",
  "2026-12"
];

const currencySymbol = (currency: Currency) =>
  ({ EUR: "€", USD: "$", ARS: "$" })[currency];

export const formatAmount = (value: number, currency: Currency) =>
  `${currencySymbol(currency)} ${Math.round(value).toLocaleString("es-ES")}`;

const filterYear = (items: Transaction[], year: number) =>
  items.filter(
    (transaction) => new Date(transaction.date).getFullYear() === year
  );

const sumByType = (items: Transaction[], type: "income" | "expense") =>
  items
    .filter((item) => item.type === type)
    .reduce((total, item) => total + item.amount, 0);

const normalizeMonth = (date: string) => date.slice(0, 7);

export function buildDashboardSummary(
  workspace: Workspace,
  data: WorkspaceData,
  currency: Currency,
  year: number
): DashboardSummary {
  const yearlyTransactions = filterYear(
    data.transactions.filter(
      (transaction) => transaction.workspaceId === workspace.id
    ),
    year
  );

  const income = sumByType(yearlyTransactions, "income");
  const expense = sumByType(yearlyTransactions, "expense");
  const saving = income - expense;
  const savingRate = income > 0 ? Math.round((saving / income) * 100) : 0;

  const monthly = MONTHS.map((month) => {
    const monthTransactions = yearlyTransactions.filter(
      (transaction) => normalizeMonth(transaction.date) === month
    );
    const monthIncome = sumByType(monthTransactions, "income");
    const monthExpense = sumByType(monthTransactions, "expense");
    return {
      month,
      income: monthIncome,
      expense: monthExpense,
      saving: monthIncome - monthExpense
    };
  });

  const categoryMap = new Map<string, number>();
  yearlyTransactions
    .filter((transaction) => transaction.type === "expense")
    .forEach((transaction) => {
      const categoryName =
        data.categories.find(
          (category) => category.id === transaction.categoryId
        )?.name || "Sin categoría";
      categoryMap.set(
        categoryName,
        (categoryMap.get(categoryName) || 0) + transaction.amount
      );
    });

  const savingsByCurrency = buildSavingsByCurrency(data.accounts);

  return {
    workspace,
    activeCurrency: currency,
    availableCurrencies: ["EUR", "USD", "ARS"],
    metrics: [
      {
        label: "Ingresos anuales",
        value: formatAmount(income, currency),
        detail: "Consolidado del grupo"
      },
      {
        label: "Gastos anuales",
        value: formatAmount(expense, currency),
        tone: expense > income ? "negative" : "neutral",
        detail: `${year}`
      },
      {
        label: "Ahorro neto",
        value: formatAmount(saving, currency),
        tone: saving >= 0 ? "positive" : "negative",
        detail: `${savingRate}% de ahorro`
      },
      {
        label: "Metas activas",
        value: `${data.goals.filter((goal) => goal.status === "active").length}`,
        detail: "Objetivos en curso"
      }
    ],
    savingsByCurrency,
    annual: {
      income,
      expense,
      saving,
      savingRate
    },
    monthly,
    spendingByCategory: Array.from(categoryMap.entries())
      .map(([categoryName, amount]) => ({ category: categoryName, amount }))
      .sort((left, right) => right.amount - left.amount),
    goals: data.goals
  };
}

export function buildMonthlyReport(
  workspaceId: string,
  month: string,
  transactions: Transaction[],
  budgets: Budget[],
  categories: Category[]
): MonthlyReport {
  const scopedTransactions = transactions.filter(
    (transaction) =>
      transaction.workspaceId === workspaceId &&
      normalizeMonth(transaction.date) === month
  );
  const income = sumByType(scopedTransactions, "income");
  const expense = sumByType(scopedTransactions, "expense");
  const budgetsForMonth = budgets.filter(
    (budget) => budget.workspaceId === workspaceId && budget.month === month
  );
  return {
    month,
    income,
    expense,
    saving: income - expense,
    budgets: budgetsForMonth.map((budget) => {
      const category = categories.find((item) => item.id === budget.categoryId);
      const actual = scopedTransactions
        .filter(
          (transaction) =>
            transaction.categoryId === budget.categoryId &&
            transaction.type === "expense"
        )
        .reduce((total, transaction) => total + transaction.amount, 0);
      return {
        category: category?.name || "Sin categoría",
        planned: budget.plannedAmount,
        actual
      };
    })
  };
}

export function buildAnnualReport(
  workspaceId: string,
  year: number,
  transactions: Transaction[],
  budgets: Budget[],
  categories: Category[]
): AnnualReport {
  const months = MONTHS.filter((month) => month.startsWith(String(year)));
  const reports = months.map((month) =>
    buildMonthlyReport(workspaceId, month, transactions, budgets, categories)
  );
  return {
    year,
    totals: reports.reduce(
      (accumulator, report) => ({
        income: accumulator.income + report.income,
        expense: accumulator.expense + report.expense,
        saving: accumulator.saving + report.saving
      }),
      { income: 0, expense: 0, saving: 0 }
    ),
    months: reports
  };
}

export function buildSavingsByCurrency(accounts: Account[]) {
  const grouped = new Map<
    Currency,
    {
      amount: number;
      liquidityType: Account["liquidityType"];
      accountNames: string[];
    }
  >();
  accounts.forEach((account) => {
    const current = grouped.get(account.currency) || {
      amount: 0,
      liquidityType: account.liquidityType,
      accountNames: []
    };
    current.amount += account.currentBalance;
    current.accountNames.push(account.name);
    grouped.set(account.currency, current);
  });
  return Array.from(grouped.entries()).map(([currency, data]) => ({
    currency,
    amount: data.amount,
    liquidityType: data.liquidityType,
    accountNames: data.accountNames
  }));
}

export function getGoalEta(goal: Goal): string {
  const remaining = goal.targetAmount - goal.currentAmount;
  if (remaining <= 0) return "Meta alcanzada";
  if (!goal.monthlyContributionTarget) return "Sin aporte definido";
  const months = Math.ceil(remaining / goal.monthlyContributionTarget);
  return months < 12
    ? `En ~${months} meses`
    : `En ~${Math.ceil(months / 12)} años`;
}
