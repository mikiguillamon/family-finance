import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repoRoot = process.cwd();
const postgresModulePath = pathToFileURL(
  path.join(
    repoRoot,
    "src/backend/dist/backend/src/infrastructure/repositories/postgres.repository.js"
  )
).href;

const {
  InMemoryPostgresGateway,
  PostgresConfigurationError,
  PostgresFinanceRepository
} = await import(postgresModulePath);

const fixturePath = path.join(repoRoot, "src/backend/data/sheets-db.json");
const fixture = JSON.parse(await readFile(fixturePath, "utf8"));

const gateway = new InMemoryPostgresGateway(fixture);
const repository = new PostgresFinanceRepository({ gateway });

const session = await repository.getSession("usr_chufi");
assert.equal(session.activeWorkspaceId, "ws_family_home");

const workspace = await repository.createWorkspace(
  "Postgres Workspace",
  "usr_chufi"
);
assert.equal(workspace.name, "Postgres Workspace");

const updatedAccount = await repository.updateAccount(
  "ws_family_home",
  "acc_santander_chufi",
  {
    currentBalance: 777
  }
);
assert.equal(updatedAccount.currentBalance, 777);

const transaction = await repository.createTransaction({
  workspaceId: "ws_family_home",
  date: "2026-06-18",
  description: "Postgres verify",
  amount: 33,
  currency: "EUR",
  type: "expense",
  categoryId: "cat_travel",
  fromAccountId: "acc_santander_chufi",
  toAccountId: "",
  ownerUserId: "usr_chufi",
  notes: ""
});
assert.equal(transaction.description, "Postgres verify");

const goal = await repository.createGoal({
  workspaceId: "ws_family_home",
  name: "Postgres Goal",
  targetAmount: 900,
  currentAmount: 0,
  monthlyContributionTarget: 90,
  currency: "EUR",
  liquidityType: "inmediata",
  description: "verify",
  status: "active"
});
assert.equal(goal.name, "Postgres Goal");

const budget = await repository.upsertBudget({
  workspaceId: "ws_family_home",
  month: "2026-08",
  categoryId: "cat_housing",
  plannedAmount: 456,
  currency: "EUR"
});
assert.equal(budget.plannedAmount, 456);

const workspaceData = await repository.getWorkspaceData("ws_family_home");
assert.ok(
  workspaceData.transactions.some((item) => item.id === transaction.id)
);
assert.ok(workspaceData.goals.some((item) => item.id === goal.id));
assert.ok(workspaceData.budgets.some((item) => item.id === budget.id));

let configurationErrorCaught = false;
try {
  new PostgresFinanceRepository({ databaseUrl: "" });
} catch (error) {
  configurationErrorCaught = error instanceof PostgresConfigurationError;
}

assert.equal(configurationErrorCaught, true);

console.log("Postgres repository verification passed.");
