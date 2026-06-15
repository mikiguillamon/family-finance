"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatAmount = void 0;
exports.buildDashboardSummary = buildDashboardSummary;
exports.buildMonthlyReport = buildMonthlyReport;
exports.buildAnnualReport = buildAnnualReport;
exports.buildSavingsByCurrency = buildSavingsByCurrency;
exports.getGoalEta = getGoalEta;
var MONTHS = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
var currencySymbol = function (currency) {
    return ({ EUR: "€", USD: "$", ARS: "$" })[currency];
};
var formatAmount = function (value, currency) {
    return "".concat(currencySymbol(currency), " ").concat(Math.round(value).toLocaleString("es-ES"));
};
exports.formatAmount = formatAmount;
var toBase = function (value, currency, fx) {
    if (currency === "EUR")
        return value;
    return value / fx[currency];
};
var filterYear = function (items, year) {
    return items.filter(function (transaction) { return new Date(transaction.date).getFullYear() === year; });
};
var sumByType = function (items, type) {
    return items
        .filter(function (item) { return item.type === type; })
        .reduce(function (total, item) { return total + item.amount; }, 0);
};
var normalizeMonth = function (date) { return date.slice(0, 7); };
function buildDashboardSummary(workspace, data, currency, year) {
    var yearlyTransactions = filterYear(data.transactions.filter(function (transaction) { return transaction.workspaceId === workspace.id; }), year);
    var income = sumByType(yearlyTransactions, "income");
    var expense = sumByType(yearlyTransactions, "expense");
    var saving = income - expense;
    var savingRate = income > 0 ? Math.round((saving / income) * 100) : 0;
    var monthly = MONTHS.map(function (month) {
        var monthTransactions = yearlyTransactions.filter(function (transaction) { return normalizeMonth(transaction.date) === month; });
        var monthIncome = sumByType(monthTransactions, "income");
        var monthExpense = sumByType(monthTransactions, "expense");
        return {
            month: month,
            income: monthIncome,
            expense: monthExpense,
            saving: monthIncome - monthExpense
        };
    });
    var categoryMap = new Map();
    yearlyTransactions
        .filter(function (transaction) { return transaction.type === "expense"; })
        .forEach(function (transaction) {
        var _a;
        var categoryName = ((_a = data.categories.find(function (category) { return category.id === transaction.categoryId; })) === null || _a === void 0 ? void 0 : _a.name) ||
            "Sin categoría";
        categoryMap.set(categoryName, (categoryMap.get(categoryName) || 0) + transaction.amount);
    });
    var savingsByCurrency = buildSavingsByCurrency(data.accounts);
    return {
        workspace: workspace,
        activeCurrency: currency,
        availableCurrencies: ["EUR", "USD", "ARS"],
        metrics: [
            {
                label: "Ingresos anuales",
                value: (0, exports.formatAmount)(income, currency),
                detail: "Consolidado del grupo"
            },
            {
                label: "Gastos anuales",
                value: (0, exports.formatAmount)(expense, currency),
                tone: expense > income ? "negative" : "neutral",
                detail: "".concat(year)
            },
            {
                label: "Ahorro neto",
                value: (0, exports.formatAmount)(saving, currency),
                tone: saving >= 0 ? "positive" : "negative",
                detail: "".concat(savingRate, "% de ahorro")
            },
            {
                label: "Metas activas",
                value: "".concat(data.goals.filter(function (goal) { return goal.status === "active"; }).length),
                detail: "Objetivos en curso"
            }
        ],
        savingsByCurrency: savingsByCurrency,
        annual: {
            income: income,
            expense: expense,
            saving: saving,
            savingRate: savingRate
        },
        monthly: monthly,
        spendingByCategory: Array.from(categoryMap.entries())
            .map(function (_a) {
            var categoryName = _a[0], amount = _a[1];
            return ({ category: categoryName, amount: amount });
        })
            .sort(function (left, right) { return right.amount - left.amount; }),
        goals: data.goals
    };
}
function buildMonthlyReport(workspaceId, month, transactions, budgets, categories) {
    var scopedTransactions = transactions.filter(function (transaction) { return transaction.workspaceId === workspaceId && normalizeMonth(transaction.date) === month; });
    var income = sumByType(scopedTransactions, "income");
    var expense = sumByType(scopedTransactions, "expense");
    var budgetsForMonth = budgets.filter(function (budget) { return budget.workspaceId === workspaceId && budget.month === month; });
    return {
        month: month,
        income: income,
        expense: expense,
        saving: income - expense,
        budgets: budgetsForMonth.map(function (budget) {
            var category = categories.find(function (item) { return item.id === budget.categoryId; });
            var actual = scopedTransactions
                .filter(function (transaction) { return transaction.categoryId === budget.categoryId && transaction.type === "expense"; })
                .reduce(function (total, transaction) { return total + transaction.amount; }, 0);
            return {
                category: (category === null || category === void 0 ? void 0 : category.name) || "Sin categoría",
                planned: budget.plannedAmount,
                actual: actual
            };
        })
    };
}
function buildAnnualReport(workspaceId, year, transactions, budgets, categories) {
    var months = MONTHS.filter(function (month) { return month.startsWith(String(year)); });
    var reports = months.map(function (month) {
        return buildMonthlyReport(workspaceId, month, transactions, budgets, categories);
    });
    return {
        year: year,
        totals: reports.reduce(function (accumulator, report) { return ({
            income: accumulator.income + report.income,
            expense: accumulator.expense + report.expense,
            saving: accumulator.saving + report.saving
        }); }, { income: 0, expense: 0, saving: 0 }),
        months: reports
    };
}
function buildSavingsByCurrency(accounts) {
    var grouped = new Map();
    accounts.forEach(function (account) {
        var current = grouped.get(account.currency) || {
            amount: 0,
            liquidityType: account.liquidityType,
            accountNames: []
        };
        current.amount += account.currentBalance;
        current.accountNames.push(account.name);
        grouped.set(account.currency, current);
    });
    return Array.from(grouped.entries()).map(function (_a) {
        var currency = _a[0], data = _a[1];
        return ({
            currency: currency,
            amount: data.amount,
            liquidityType: data.liquidityType,
            accountNames: data.accountNames
        });
    });
}
function getGoalEta(goal) {
    var remaining = goal.targetAmount - goal.currentAmount;
    if (remaining <= 0)
        return "Meta alcanzada";
    if (!goal.monthlyContributionTarget)
        return "Sin aporte definido";
    var months = Math.ceil(remaining / goal.monthlyContributionTarget);
    return months < 12 ? "En ~".concat(months, " meses") : "En ~".concat(Math.ceil(months / 12), " a\u00F1os");
}
