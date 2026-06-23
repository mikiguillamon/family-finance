import { FormEvent, useEffect, useState } from "react";
import {
  Account,
  Category,
  Currency,
  GoogleSheetsBootstrapResult,
  RecurringRule,
  RecurringRuleExecutionResult,
  TransactionType,
  WorkspaceBackupReview,
  WorkspaceData
} from "@family-finance/domain";
import { api } from "../app/api";
import { PageIntro, SectionCard } from "../components/Ui";

export function SettingsPage({
  workspaceId,
  onWorkspaceChange,
  onSessionRefresh
}: {
  workspaceId: string;
  onWorkspaceChange: (workspaceId: string) => void;
  onSessionRefresh: () => Promise<void>;
}) {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [providerStatus, setProviderStatus] = useState<{
    provider: string;
    ready: boolean;
    checks: Record<string, boolean>;
  } | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [bootstrapBusy, setBootstrapBusy] = useState(false);
  const [bootstrapResult, setBootstrapResult] =
    useState<GoogleSheetsBootstrapResult | null>(null);
  const [recurringExecutionMonth, setRecurringExecutionMonth] =
    useState("2026-06");
  const [recurringExecutionResult, setRecurringExecutionResult] =
    useState<RecurringRuleExecutionResult | null>(null);
  const [backupImportText, setBackupImportText] = useState("");
  const [backupReview, setBackupReview] =
    useState<WorkspaceBackupReview | null>(null);
  const [parsedBackup, setParsedBackup] = useState<WorkspaceData | null>(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [workspaceMessage, setWorkspaceMessage] = useState("");
  const [categoryForm, setCategoryForm] = useState<{
    name: string;
    kind: Category["kind"];
  }>({
    name: "",
    kind: "expense"
  });
  const [recurringRuleForm, setRecurringRuleForm] = useState<
    Omit<RecurringRule, "id" | "workspaceId">
  >({
    name: "",
    amount: 0,
    currency: "EUR",
    cadence: "monthly",
    categoryId: "",
    type: "expense" as TransactionType
  });

  useEffect(() => {
    api.currencies().then(setCurrencies);
    api.categories(workspaceId).then(setCategories);
    api.accounts(workspaceId).then(setAccounts);
    api.recurringRules(workspaceId).then(setRecurringRules);
    api.providerStatus().then(setProviderStatus);
  }, [workspaceId]);

  async function onCreateWorkspace(event: FormEvent) {
    event.preventDefault();
    const workspace = await api.createWorkspace(workspaceName);
    await onSessionRefresh();
    onWorkspaceChange(workspace.id);
    setWorkspaceName("");
    setWorkspaceMessage(`Workspace creado: ${workspace.name}`);
  }

  async function onInviteMember(event: FormEvent) {
    event.preventDefault();
    await api.inviteWorkspaceMember(workspaceId, inviteEmail);
    setInviteEmail("");
    setWorkspaceMessage("Invitación creada correctamente.");
  }

  async function onExportBackup() {
    setBackupBusy(true);
    try {
      const backup = await api.workspaceBackup(workspaceId);
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json"
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `workspace-${workspaceId}-backup.json`;
      link.click();
      URL.revokeObjectURL(url);
      setWorkspaceMessage("Backup exportado correctamente.");
    } finally {
      setBackupBusy(false);
    }
  }

  async function reloadOperationalData() {
    const [nextCategories, nextAccounts, nextRules] = await Promise.all([
      api.categories(workspaceId),
      api.accounts(workspaceId),
      api.recurringRules(workspaceId)
    ]);
    setCategories(nextCategories);
    setAccounts(nextAccounts);
    setRecurringRules(nextRules);
  }

  async function onSaveAccountBalance(
    accountId: string,
    currentBalance: number
  ) {
    await api.updateAccountBalance(workspaceId, accountId, currentBalance);
    const nextAccounts = await api.accounts(workspaceId);
    setAccounts(nextAccounts);
    setWorkspaceMessage("Saldo de cuenta actualizado.");
  }

  function onAccountBalanceChange(accountId: string, currentBalance: number) {
    setAccounts((current) =>
      current.map((account) =>
        account.id === accountId ? { ...account, currentBalance } : account
      )
    );
  }

  async function onCreateRecurringRule(event: FormEvent) {
    event.preventDefault();
    await api.createRecurringRule({
      ...recurringRuleForm,
      workspaceId
    });
    const nextRules = await api.recurringRules(workspaceId);
    setRecurringRules(nextRules);
    setRecurringRuleForm({
      name: "",
      amount: 0,
      currency: "EUR",
      cadence: "monthly",
      categoryId: "",
      type: "expense"
    });
    setWorkspaceMessage("Regla recurrente creada.");
  }

  async function onExecuteRecurringRules(event: FormEvent) {
    event.preventDefault();
    const result = await api.executeRecurringRules({
      workspaceId,
      month: recurringExecutionMonth
    });
    setRecurringExecutionResult(result);
    await reloadOperationalData();
    setWorkspaceMessage("Ejecucion recurrente completada.");
  }

  async function onCreateCategory(event: FormEvent) {
    event.preventDefault();
    try {
      await api.createCategory({
        workspaceId,
        name: categoryForm.name,
        kind: categoryForm.kind
      });
      const nextCategories = await api.categories(workspaceId);
      setCategories(nextCategories);
      setCategoryForm({
        name: "",
        kind: "expense"
      });
      setWorkspaceMessage("Categoria creada.");
    } catch (error) {
      setWorkspaceMessage(
        error instanceof Error
          ? error.message
          : "No se pudo crear la categoria."
      );
    }
  }

  async function onReviewBackupImport(event: FormEvent) {
    event.preventDefault();
    try {
      const backup = JSON.parse(backupImportText) as WorkspaceData;
      setParsedBackup(backup);
      const review = await api.reviewWorkspaceBackup(workspaceId, backup);
      setBackupReview(review);
    } catch {
      setParsedBackup(null);
      setBackupReview(null);
      setWorkspaceMessage("El JSON del backup no es valido.");
    }
  }

  async function onImportBackup() {
    if (!parsedBackup || !backupReview?.valid) return;
    await api.importWorkspaceBackup(workspaceId, parsedBackup);
    await reloadOperationalData();
    setWorkspaceMessage("Backup importado correctamente.");
  }

  async function onBootstrapGoogleSheetsToPostgres() {
    setBootstrapBusy(true);
    try {
      const result = await api.bootstrapGoogleSheetsToPostgres({});
      setBootstrapResult(result);
      await onSessionRefresh();
      await reloadOperationalData();
      setWorkspaceMessage("Bootstrap Sheets -> Postgres completado.");
    } catch (error) {
      setWorkspaceMessage(
        error instanceof Error
          ? error.message
          : "No se pudo ejecutar el bootstrap desde Google Sheets."
      );
    } finally {
      setBootstrapBusy(false);
    }
  }

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Ajustes"
        title="Administración y mantenimiento del workspace"
        description="Superficie reservada para catálogo, proveedor de datos, backup, workspaces y configuración operativa avanzada."
        actions={<div className="pill-static">{accounts.length} cuentas</div>}
      >
        <div className="inline-meta-list">
          <span>{categories.length} categorías</span>
          <span>{recurringRules.length} reglas recurrentes</span>
          <span>Separado de la operación diaria</span>
        </div>
      </PageIntro>

      <SectionCard
        title="Gestion de workspaces"
        subtitle="Alta básica e invitaciones del grupo activo"
      >
        <div className="page-stack">
          <form className="form-grid" onSubmit={onCreateWorkspace}>
            <input
              placeholder="Nuevo workspace"
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
            />
            <button
              type="submit"
              className="primary-button"
              disabled={!workspaceName.trim()}
            >
              Crear workspace
            </button>
          </form>

          <form className="form-grid" onSubmit={onInviteMember}>
            <input
              placeholder="Email a invitar"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
            />
            <button
              type="submit"
              className="primary-button"
              disabled={!inviteEmail.trim()}
            >
              Invitar miembro
            </button>
          </form>

          {workspaceMessage ? (
            <div className="row-meta">{workspaceMessage}</div>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard
        title="Backup"
        subtitle="Exportación JSON del workspace activo"
      >
        <div className="page-stack">
          <button
            type="button"
            className="primary-button"
            onClick={onExportBackup}
            disabled={backupBusy}
          >
            {backupBusy ? "Exportando..." : "Descargar backup JSON"}
          </button>
          <div className="row-meta">
            La exportación es de solo lectura y no modifica el backend.
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Importar backup"
        subtitle="Review e importación segura del workspace activo"
      >
        <div className="page-stack">
          <form className="page-stack" onSubmit={onReviewBackupImport}>
            <textarea
              className="code-area"
              placeholder="Pega aquí el JSON del backup exportado"
              value={backupImportText}
              onChange={(event) => setBackupImportText(event.target.value)}
            />
            <button
              type="submit"
              className="primary-button"
              disabled={!backupImportText.trim()}
            >
              Revisar backup
            </button>
          </form>

          {backupReview ? (
            <div className="list-stack">
              <div className="row-card">
                <div>
                  <strong>Estado de review</strong>
                  <div className="row-meta">
                    Validación previa a la importación
                  </div>
                </div>
                <div
                  className={`status-chip ${backupReview.valid ? "ready" : "not-ready"}`}
                >
                  {backupReview.valid ? "valid" : "invalid"}
                </div>
              </div>
              {Object.entries(backupReview.counts).map(([key, value]) => (
                <div key={key} className="row-card">
                  <div>
                    <strong>{key}</strong>
                    <div className="row-meta">
                      Registros detectados en backup
                    </div>
                  </div>
                  <div className="row-value">{value}</div>
                </div>
              ))}
              {backupReview.warnings.map((warning) => (
                <div key={warning} className="row-meta">
                  {warning}
                </div>
              ))}
              <button
                type="button"
                className="primary-button"
                onClick={onImportBackup}
                disabled={!backupReview.valid}
              >
                Confirmar importación
              </button>
            </div>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard
        title="Proveedor de datos"
        subtitle="Estado básico del backend activo"
      >
        {providerStatus ? (
          <div className="page-stack">
            <div className="list-stack">
              <div className="row-card">
                <div>
                  <strong>{providerStatus.provider}</strong>
                  <div className="row-meta">Proveedor activo</div>
                </div>
                <div
                  className={`status-chip ${providerStatus.ready ? "ready" : "not-ready"}`}
                >
                  {providerStatus.ready ? "ready" : "incomplete"}
                </div>
              </div>
              {Object.entries(providerStatus.checks).map(([key, value]) => (
                <div key={key} className="row-card">
                  <div>
                    <strong>{key}</strong>
                    <div className="row-meta">
                      Comprobación de configuración
                    </div>
                  </div>
                  <div
                    className={`status-chip ${value ? "ready" : "not-ready"}`}
                  >
                    {value ? "ok" : "missing"}
                  </div>
                </div>
              ))}
            </div>

            <div className="page-stack">
              <button
                type="button"
                className="primary-button"
                onClick={onBootstrapGoogleSheetsToPostgres}
                disabled={bootstrapBusy}
              >
                {bootstrapBusy
                  ? "Migrando desde Google Sheets..."
                  : "Bootstrap Google Sheets -> Postgres"}
              </button>
              <div className="row-meta">
                Requiere `DATABASE_URL` y credenciales válidas de Google Sheets
                en el backend desplegado.
              </div>
            </div>

            {bootstrapResult ? (
              <div className="list-stack">
                <div className="row-card">
                  <div>
                    <strong>{bootstrapResult.message}</strong>
                    <div className="row-meta">
                      {bootstrapResult.source} {"->"} {bootstrapResult.target}
                    </div>
                  </div>
                  <div className="row-value">
                    {bootstrapResult.workspacesImported}
                  </div>
                </div>
                {bootstrapResult.imported.map((item) => (
                  <div key={item.workspaceId} className="row-card">
                    <div>
                      <strong>{item.workspaceId}</strong>
                      <div className="row-meta">
                        {item.transactionCount} transacciones ·{" "}
                        {item.accountCount} cuentas
                      </div>
                    </div>
                    <div className="row-value">
                      {item.budgetCount} presupuestos / {item.goalCount} metas
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="row-meta">Cargando estado del proveedor...</div>
        )}
      </SectionCard>

      <SectionCard
        title="Cuentas del grupo"
        subtitle="Saldos operativos del workspace activo"
      >
        <div className="list-stack">
          {accounts.map((account) => (
            <div key={account.id} className="row-card">
              <div>
                <strong>{account.name}</strong>
                <div className="row-meta">
                  {account.type} · {account.currency} · {account.liquidityType}
                </div>
              </div>
              <div className="form-grid">
                <input
                  type="number"
                  value={account.currentBalance}
                  onChange={(event) =>
                    onAccountBalanceChange(
                      account.id,
                      Number(event.target.value)
                    )
                  }
                />
                <button
                  type="button"
                  className="primary-button"
                  onClick={() =>
                    onSaveAccountBalance(account.id, account.currentBalance)
                  }
                >
                  Guardar saldo
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Reglas recurrentes"
        subtitle="Base operativa para futuros movimientos automáticos"
      >
        <div className="page-stack">
          <form className="form-grid" onSubmit={onCreateRecurringRule}>
            <input
              placeholder="Nombre de regla"
              value={recurringRuleForm.name}
              onChange={(event) =>
                setRecurringRuleForm({
                  ...recurringRuleForm,
                  name: event.target.value
                })
              }
            />
            <input
              type="number"
              placeholder="Importe"
              value={recurringRuleForm.amount}
              onChange={(event) =>
                setRecurringRuleForm({
                  ...recurringRuleForm,
                  amount: Number(event.target.value)
                })
              }
            />
            <select
              value={recurringRuleForm.type}
              onChange={(event) =>
                setRecurringRuleForm({
                  ...recurringRuleForm,
                  type: event.target.value as TransactionType
                })
              }
            >
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
              <option value="transfer">Transferencia</option>
              <option value="adjustment">Ajuste</option>
              <option value="saving_contribution">Aporte</option>
            </select>
            <select
              value={recurringRuleForm.categoryId || ""}
              onChange={(event) =>
                setRecurringRuleForm({
                  ...recurringRuleForm,
                  categoryId: event.target.value || undefined
                })
              }
            >
              <option value="">Sin categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="primary-button"
              disabled={!recurringRuleForm.name.trim()}
            >
              Crear regla
            </button>
          </form>

          <form className="form-grid" onSubmit={onExecuteRecurringRules}>
            <input
              type="month"
              value={recurringExecutionMonth}
              onChange={(event) =>
                setRecurringExecutionMonth(event.target.value)
              }
            />
            <button
              type="submit"
              className="primary-button"
              disabled={!recurringExecutionMonth}
            >
              Ejecutar reglas del mes
            </button>
          </form>

          {recurringExecutionResult ? (
            <div className="list-stack">
              <div className="row-card">
                <div>
                  <strong>{recurringExecutionResult.month}</strong>
                  <div className="row-meta">Resumen de ejecución</div>
                </div>
                <div className="row-value">
                  {recurringExecutionResult.createdCount} creadas /{" "}
                  {recurringExecutionResult.skippedCount} omitidas
                </div>
              </div>
              {recurringExecutionResult.createdTransactions.map(
                (transaction) => (
                  <div key={transaction.id} className="row-card">
                    <div>
                      <strong>{transaction.description}</strong>
                      <div className="row-meta">
                        {transaction.date} · {transaction.type}
                      </div>
                    </div>
                    <div className="row-value">
                      {transaction.amount.toLocaleString("es-ES")}{" "}
                      {transaction.currency}
                    </div>
                  </div>
                )
              )}
            </div>
          ) : null}

          <div className="list-stack">
            {recurringRules.map((rule) => (
              <div key={rule.id} className="row-card">
                <div>
                  <strong>{rule.name}</strong>
                  <div className="row-meta">
                    {rule.type} · {rule.cadence} · {rule.currency}
                  </div>
                  <div className="row-meta">
                    Ejecutada: {rule.appliedMonths?.join(", ") || "nunca"}
                  </div>
                </div>
                <div className="row-value">
                  {rule.amount.toLocaleString("es-ES")}
                </div>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Monedas soportadas"
        subtitle="Configuración base para consolidación y FX"
      >
        <div className="pill-group">
          {currencies.map((currency) => (
            <span key={currency} className="pill-static">
              {currency}
            </span>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Categorías del grupo"
        subtitle="Taxonomía inicial preparada para presupuestos y reportes"
      >
        <div className="page-stack">
          <form className="form-grid" onSubmit={onCreateCategory}>
            <input
              placeholder="Nueva categoría"
              value={categoryForm.name}
              onChange={(event) =>
                setCategoryForm({
                  ...categoryForm,
                  name: event.target.value
                })
              }
            />
            <select
              value={categoryForm.kind}
              onChange={(event) =>
                setCategoryForm({
                  ...categoryForm,
                  kind: event.target.value as Category["kind"]
                })
              }
            >
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
              <option value="transfer">Transferencia</option>
              <option value="system">Sistema</option>
            </select>
            <button
              type="submit"
              className="primary-button"
              disabled={!categoryForm.name.trim()}
            >
              Crear categoría
            </button>
          </form>

          <div className="list-stack">
            {categories.map((category) => (
              <div key={category.id} className="row-card">
                <div>
                  <strong>{category.name}</strong>
                  <div className="row-meta">{category.kind}</div>
                </div>
                <div className="row-value">{category.id}</div>
              </div>
            ))}
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
