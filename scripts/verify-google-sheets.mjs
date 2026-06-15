import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repoRoot = process.cwd();
const backendModulePath = pathToFileURL(
  path.join(
    repoRoot,
    "src/backend/dist/backend/src/infrastructure/repositories/google-sheets.repository.js"
  )
).href;

const {
  GoogleSheetsConfigurationError,
  GoogleSheetsFinanceRepository,
  InMemoryGoogleSheetsGateway
} = await import(backendModulePath);

const fixturePath = path.join(repoRoot, "src/backend/data/sheets-db.json");
const fixture = JSON.parse(await readFile(fixturePath, "utf8"));

const gateway = new InMemoryGoogleSheetsGateway();
await gateway.saveWorkspaceData(fixture);

const repository = new GoogleSheetsFinanceRepository({ gateway });

const session = await repository.getSession("usr_chufi");
assert.equal(session.activeWorkspaceId, "ws_family_home");
assert.equal(session.workspaces.length, 1);

const transactions = await repository.listTransactions({
  workspaceId: "ws_family_home",
  year: 2026
});
assert.equal(transactions.length, fixture.transactions.length);

const createdWorkspace = await repository.createWorkspace(
  "Nuevo Espacio",
  "usr_chufi"
);
assert.equal(createdWorkspace.name, "Nuevo Espacio");

const invitation = await repository.inviteMember(
  createdWorkspace.id,
  "nuevo@example.com"
);
assert.equal(invitation.email, "nuevo@example.com");

const updatedAccount = await repository.updateAccount(
  "ws_family_home",
  "acc_santander_chufi",
  {
    currentBalance: 999.99
  }
);
assert.equal(updatedAccount.currentBalance, 999.99);

const createdTransaction = await repository.createTransaction({
  workspaceId: "ws_family_home",
  date: "2026-06-16",
  description: "Verificacion Sheets",
  amount: 15.5,
  currency: "EUR",
  type: "expense",
  categoryId: "cat_travel",
  fromAccountId: "acc_santander_chufi",
  toAccountId: "",
  ownerUserId: "usr_chufi",
  notes: "script verification"
});
assert.equal(createdTransaction.description, "Verificacion Sheets");

const createdGoal = await repository.createGoal({
  workspaceId: "ws_family_home",
  name: "Meta Script",
  targetAmount: 500,
  currentAmount: 0,
  monthlyContributionTarget: 50,
  currency: "EUR",
  liquidityType: "inmediata",
  description: "goal from verify script",
  status: "active"
});
assert.equal(createdGoal.name, "Meta Script");

const contribution = await repository.addGoalContribution({
  goalId: createdGoal.id,
  workspaceId: "ws_family_home",
  month: "2026-06",
  amount: 25
});
assert.equal(contribution.amount, 25);

const budget = await repository.upsertBudget({
  workspaceId: "ws_family_home",
  month: "2026-07",
  categoryId: "cat_housing",
  plannedAmount: 123,
  currency: "EUR"
});
assert.equal(budget.plannedAmount, 123);

const workspaceData = await repository.getWorkspaceData("ws_family_home");
assert.ok(
  workspaceData.transactions.some((item) => item.id === createdTransaction.id)
);
assert.ok(
  workspaceData.goals.some(
    (item) => item.id === createdGoal.id && item.currentAmount === 25
  )
);
assert.ok(workspaceData.budgets.some((item) => item.id === budget.id));

const snapshot = gateway.snapshot();
assert.ok(Array.isArray(snapshot.transactions));
assert.ok(
  snapshot.transactions.some((row) => row.id === createdTransaction.id)
);
assert.ok(snapshot.goals.some((row) => row.id === createdGoal.id));
assert.ok(snapshot.budgets.some((row) => row.id === budget.id));

let configurationErrorCaught = false;
try {
  new GoogleSheetsFinanceRepository({
    spreadsheetId: "",
    serviceAccountEmail: "",
    privateKey: ""
  });
} catch (error) {
  configurationErrorCaught = error instanceof GoogleSheetsConfigurationError;
}

assert.equal(configurationErrorCaught, true);

console.log("Google Sheets repository verification passed.");
