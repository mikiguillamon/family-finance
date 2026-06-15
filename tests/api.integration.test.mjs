import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const workspaceId = "ws_family_home";
const userId = "usr_chufi";
const sourceDataFile = path.resolve("src/backend/data/sheets-db.json");

let tempDir;
let tempDataFile;
let service;

async function loadModule(modulePath) {
  const moduleUrl = pathToFileURL(path.resolve(modulePath)).href;
  return import(`${moduleUrl}?t=${Date.now()}`);
}

test.before(async () => {
  tempDir = await mkdtemp(path.join(tmpdir(), "family-finance-tests-"));
  tempDataFile = path.join(tempDir, "sheets-db.test.json");
  await cp(sourceDataFile, tempDataFile);

  process.env.DATA_PROVIDER = "local-json";
  process.env.DATA_FILE = tempDataFile;

  const [{ LocalJsonFinanceRepository }, { FinanceService }] =
    await Promise.all([
      loadModule(
        "src/backend/dist/backend/src/infrastructure/repositories/local-json.repository.js"
      ),
      loadModule("src/backend/dist/backend/src/common/finance.service.js")
    ]);

  const repository = new LocalJsonFinanceRepository();
  service = new FinanceService(repository);
});

test.after(async () => {
  delete process.env.DATA_PROVIDER;
  delete process.env.DATA_FILE;
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("session bootstrap returns the active workspace", async () => {
  const session = await service.getSession(userId);
  assert.equal(session.activeWorkspaceId, workspaceId);
  assert.ok(
    session.workspaces.some((workspace) => workspace.id === workspaceId)
  );
});

test("dashboard summary returns consolidated annual metrics", async () => {
  const summary = await service.getDashboardSummary(workspaceId, "EUR", 2026);
  assert.equal(summary.workspace.id, workspaceId);
  assert.equal(summary.annual.income, 2000);
  assert.equal(summary.annual.expense, 273.28);
  assert.equal(summary.monthly.length, 12);
});

test("creating a transaction persists it in filtered listings", async () => {
  await service.createTransaction({
    workspaceId,
    date: "2026-06-20",
    description: "Compra test automatizado",
    amount: 19.95,
    currency: "EUR",
    type: "expense",
    categoryId: "cat_travel",
    fromAccountId: "acc_santander_chufi",
    toAccountId: "",
    ownerUserId: userId,
    notes: "integration test"
  });

  const transactions = await service.listTransactions({
    workspaceId,
    month: "2026-06",
    type: "expense"
  });

  assert.ok(
    transactions.some(
      (transaction) => transaction.description === "Compra test automatizado"
    )
  );
});

test("transactions can be updated through the existing service boundary", async () => {
  const created = await service.createTransaction({
    workspaceId,
    date: "2026-06-22",
    description: "Movimiento editable",
    amount: 40,
    currency: "EUR",
    type: "expense",
    categoryId: "cat_housing",
    fromAccountId: "acc_santander_chufi",
    toAccountId: "",
    ownerUserId: userId,
    notes: ""
  });

  const updated = await service.updateTransaction(workspaceId, created.id, {
    description: "Movimiento editado",
    amount: 55
  });

  assert.equal(updated.description, "Movimiento editado");
  assert.equal(updated.amount, 55);
});

test("account balance updates through the existing service boundary", async () => {
  const accountId = "acc_santander_chufi";
  const updated = await service.updateAccount(workspaceId, accountId, {
    currentBalance: 321.45
  });

  assert.equal(updated.currentBalance, 321.45);

  const accounts = await service.listAccounts(workspaceId);
  const account = accounts.find((item) => item.id === accountId);
  assert.equal(account.currentBalance, 321.45);
});

test("workspace backup stays scoped to the active workspace", async () => {
  const backup = await service.getWorkspaceData(workspaceId);
  assert.equal(backup.workspaces.length, 1);
  assert.equal(backup.workspaces[0].id, workspaceId);
  assert.ok(
    backup.transactions.every(
      (transaction) => transaction.workspaceId === workspaceId
    )
  );
});

test("categories can be listed and created with workspace scoping", async () => {
  const before = await service.listCategories(workspaceId);
  assert.ok(before.some((category) => category.id === "cat_housing"));

  const created = await service.createCategory({
    workspaceId,
    name: "Mascotas",
    kind: "expense"
  });

  assert.equal(created.workspaceId, workspaceId);
  assert.equal(created.name, "Mascotas");

  const after = await service.listCategories(workspaceId);
  assert.ok(after.some((category) => category.id === created.id));

  const otherWorkspace = await service.createWorkspace("Otro grupo", userId);
  await service.createCategory({
    workspaceId: otherWorkspace.id,
    name: "Nomina secundaria",
    kind: "income"
  });

  const originalWorkspaceCategories = await service.listCategories(workspaceId);
  const otherWorkspaceCategories = await service.listCategories(
    otherWorkspace.id
  );

  assert.ok(
    originalWorkspaceCategories.every(
      (category) => category.workspaceId === workspaceId
    )
  );
  assert.ok(
    otherWorkspaceCategories.every(
      (category) => category.workspaceId === otherWorkspace.id
    )
  );
  assert.equal(
    originalWorkspaceCategories.some(
      (category) => category.name === "Nomina secundaria"
    ),
    false
  );
});

test("invalid category creation is rejected without mutating stored categories", async () => {
  const before = await service.listCategories(workspaceId);

  await assert.rejects(
    service.createCategory({
      workspaceId,
      name: "   ",
      kind: "expense"
    }),
    /Categoria invalida/
  );

  const after = await service.listCategories(workspaceId);
  assert.equal(after.length, before.length);
});

test("recurring rules can be created through the shared repository boundary", async () => {
  await service.createRecurringRule({
    workspaceId,
    name: "Suscripcion streaming",
    amount: 12.99,
    currency: "EUR",
    cadence: "monthly",
    categoryId: "cat_travel",
    type: "expense"
  });

  const rules = await service.listRecurringRules(workspaceId);
  assert.ok(rules.some((rule) => rule.name === "Suscripcion streaming"));
});

test("recurring rule execution creates monthly transactions idempotently", async () => {
  const homeRule = await service.createRecurringRule({
    workspaceId,
    name: "Cuota guarderia",
    amount: 210,
    currency: "EUR",
    cadence: "monthly",
    categoryId: "cat_housing",
    type: "expense"
  });
  const otherWorkspace = await service.createWorkspace(
    "Workspace reglas",
    userId
  );
  await service.createRecurringRule({
    workspaceId: otherWorkspace.id,
    name: "Ingreso externo",
    amount: 900,
    currency: "EUR",
    cadence: "monthly",
    categoryId: "cat_salary",
    type: "income"
  });

  const firstRun = await service.executeRecurringRules(workspaceId, "2026-07");
  const createdHomeTransaction = firstRun.createdTransactions.find(
    (transaction) => transaction.description === "Cuota guarderia"
  );
  assert.ok(firstRun.createdCount >= 1);
  assert.equal(firstRun.skippedCount, 0);
  assert.ok(createdHomeTransaction);
  assert.equal(createdHomeTransaction.date, "2026-07-01");
  assert.equal(createdHomeTransaction.workspaceId, workspaceId);
  assert.ok(firstRun.createdRuleIds.includes(homeRule.id));

  const secondRun = await service.executeRecurringRules(workspaceId, "2026-07");
  assert.equal(secondRun.createdCount, 0);
  assert.ok(secondRun.skippedCount >= 1);
  assert.ok(secondRun.skippedRuleIds.includes(homeRule.id));

  const homeTransactions = await service.listTransactions({
    workspaceId,
    month: "2026-07"
  });
  const otherTransactions = await service.listTransactions({
    workspaceId: otherWorkspace.id,
    month: "2026-07"
  });
  const homeRules = await service.listRecurringRules(workspaceId);

  assert.equal(
    homeTransactions.filter(
      (transaction) => transaction.description === "Cuota guarderia"
    ).length,
    1
  );
  assert.equal(otherTransactions.length, 0);
  assert.ok(
    homeRules
      .find((rule) => rule.id === homeRule.id)
      ?.appliedMonths?.includes("2026-07")
  );
});

test("goal contribution history is readable and grows after a new contribution", async () => {
  const before = await service.listGoalContributions(workspaceId);

  await service.addGoalContribution({
    goalId: "goal_1",
    workspaceId,
    month: "2026-06",
    amount: 125,
    sourceAccountId: "acc_hucha_chufi"
  });

  const after = await service.listGoalContributions(workspaceId);
  assert.equal(after.length, before.length + 1);
  assert.equal(after[0].goalId, "goal_1");
});

test("workspace backup review validates and import replaces scoped data", async () => {
  const backup = await service.getWorkspaceData(workspaceId);
  backup.recurringRules.push({
    id: "rule_imported",
    workspaceId,
    name: "Backup import rule",
    amount: 44,
    currency: "EUR",
    cadence: "monthly",
    categoryId: "cat_housing",
    type: "expense"
  });

  const review = service.reviewWorkspaceBackupImport(workspaceId, backup);
  assert.equal(review.valid, true);
  assert.equal(review.counts.recurringRules >= 1, true);

  await service.importWorkspaceBackupData(workspaceId, backup);
  const rules = await service.listRecurringRules(workspaceId);
  assert.ok(rules.some((rule) => rule.id === "rule_imported"));
});

test("transaction import preview parses rows, flags duplicates and validation errors", async () => {
  const csv = [
    "date,description,amount,type,currency",
    "2026-06-13,Bizum vivienda,231.88,expense,EUR",
    "2026-06-25,Compra nueva,15.50,expense,EUR",
    "bad-date,Sin fecha,12.00,expense,EUR"
  ].join("\n");

  const preview = await service.previewTransactionImport(workspaceId, {
    source: "file",
    filename: "preview.csv",
    contentBase64: Buffer.from(csv, "utf8").toString("base64")
  });

  assert.equal(preview.rows, 3);
  assert.equal(preview.duplicates.length, 1);
  assert.equal(preview.validRows.length, 1);
  assert.equal(preview.errors.length, 1);
});

test("transaction import execution persists valid rows and records the batch", async () => {
  const csv = [
    "date,description,amount,type,currency",
    "2026-06-13,Bizum vivienda,231.88,expense,EUR",
    "2026-06-26,Supermercado importado,47.10,expense,EUR",
    "bad-date,Sin fecha,12.00,expense,EUR"
  ].join("\n");

  const result = await service.executeTransactionImport(workspaceId, {
    source: "file",
    filename: "import.csv",
    contentBase64: Buffer.from(csv, "utf8").toString("base64")
  });

  assert.equal(result.createdCount, 1);
  assert.equal(result.duplicateCount, 1);
  assert.equal(result.errorCount, 1);
  assert.equal(result.importBatch.source, "csv");
  assert.equal(result.importBatch.rows, 1);
  assert.ok(
    result.createdTransactions.some(
      (transaction) => transaction.description === "Supermercado importado"
    )
  );

  const transactions = await service.listTransactions({
    workspaceId,
    month: "2026-06"
  });
  assert.ok(
    transactions.some(
      (transaction) => transaction.description === "Supermercado importado"
    )
  );

  const workspaceData = await service.getWorkspaceData(workspaceId);
  assert.ok(
    workspaceData.imports.some(
      (item) => item.source === "csv" && item.rows === 1
    )
  );
});

test("pasted transaction import preview parses spreadsheet-style tabular data", async () => {
  const pasted = [
    "fecha\tdescription\timporte\ttipo\tmoneda",
    "15/06/2026\tNomina pegada\t2200,50\tincome\tEUR",
    "16/06/2026\tSupermercado pegado\t88,10\texpense\tEUR",
    "sin-fecha\tFila rota\t12,00\texpense\tEUR"
  ].join("\n");

  const preview = await service.previewTransactionImport(workspaceId, {
    source: "pasted",
    pastedText: pasted
  });

  assert.equal(preview.filename, "pasted-table.txt");
  assert.equal(preview.rows, 3);
  assert.equal(preview.validRows.length, 2);
  assert.equal(preview.errors.length, 1);
  assert.equal(preview.validRows[0].date, "2026-06-15");
  assert.equal(preview.validRows[0].amount, 2200.5);
});

test("pasted transaction import execution persists valid rows and records pasted source", async () => {
  const pasted = [
    "date\tdescription\tamount\ttype\tcurrency",
    "2026-06-13\tBizum vivienda\t231.88\texpense\tEUR",
    "2026-06-27\tAhorro pegado\t300.00\tsaving_contribution\tEUR",
    "bad-date\tSin fecha\t12.00\texpense\tEUR"
  ].join("\n");

  const result = await service.executeTransactionImport(workspaceId, {
    source: "pasted",
    pastedText: pasted
  });

  assert.equal(result.createdCount, 1);
  assert.equal(result.duplicateCount, 1);
  assert.equal(result.errorCount, 1);
  assert.equal(result.importBatch.source, "pasted");
  assert.ok(
    result.createdTransactions.some(
      (transaction) => transaction.description === "Ahorro pegado"
    )
  );

  const workspaceData = await service.getWorkspaceData(workspaceId);
  assert.ok(
    workspaceData.imports.some(
      (item) => item.source === "pasted" && item.rows === 1
    )
  );
});

test("google sheets bootstrap migrates workspace data into postgres", async () => {
  const [
    { GoogleSheetsFinanceRepository, InMemoryGoogleSheetsGateway },
    { PostgresFinanceRepository, InMemoryPostgresGateway }
  ] = await Promise.all([
    loadModule(
      "src/backend/dist/backend/src/infrastructure/repositories/google-sheets.repository.js"
    ),
    loadModule(
      "src/backend/dist/backend/src/infrastructure/repositories/postgres.repository.js"
    )
  ]);

  const sourceGateway = new InMemoryGoogleSheetsGateway();
  const sourceData = await service.getWorkspaceData(workspaceId);
  await sourceGateway.saveWorkspaceData({
    ...sourceData,
    users: [
      {
        id: userId,
        email: "chufi@example.com",
        fullName: "Chufi"
      }
    ],
    memberships: [
      {
        id: "membership_bootstrap",
        workspaceId,
        userId,
        role: "owner"
      }
    ],
    workspaces: sourceData.workspaces
  });

  const sourceRepository = new GoogleSheetsFinanceRepository({
    gateway: sourceGateway
  });
  const targetRepository = new PostgresFinanceRepository({
    gateway: new InMemoryPostgresGateway()
  });

  const result = await service.bootstrapPostgresFromGoogleSheets(
    userId,
    undefined,
    {
      sourceRepository,
      targetRepository
    }
  );

  assert.equal(result.workspacesImported, 1);
  assert.equal(result.imported[0].workspaceId, workspaceId);
  assert.ok(
    result.imported[0].transactionCount >= sourceData.transactions.length
  );

  const migratedData = await targetRepository.getWorkspaceData(workspaceId);
  assert.equal(migratedData.workspaces[0].id, workspaceId);
  assert.ok(
    migratedData.transactions.some(
      (transaction) =>
        transaction.description === sourceData.transactions[0].description
    )
  );
});

test("google sheets bootstrap fails fast when source or target configuration is missing", async () => {
  await assert.rejects(
    service.bootstrapPostgresFromGoogleSheets(userId),
    /requires .*GOOGLE_SHEETS.*DATABASE_URL|GOOGLE_SHEETS|DATABASE_URL/
  );
});
