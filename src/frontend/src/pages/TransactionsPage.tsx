import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Account,
  Category,
  Currency,
  Transaction,
  TransactionImportExecutionResult,
  TransactionImportPreview,
  TransactionType,
  TransactionsWorkspaceSummary
} from "@family-finance/domain";
import { api } from "../app/api";
import {
  MetricCard,
  MetricGrid,
  PageIntro,
  SectionCard
} from "../components/Ui";

type TransactionDraft = Omit<
  Transaction,
  "id" | "createdAt" | "updatedAt" | "workspaceId"
>;

function createTransactionDraft(
  accounts: Account[],
  categories: Category[],
  overrides: Partial<TransactionDraft> = {}
): TransactionDraft {
  const expenseCategory =
    categories.find((category) => category.kind === "expense") || categories[0];
  const primaryAccount = accounts[0];

  return {
    date: "2026-06-15",
    description: "",
    amount: 0,
    currency: "EUR" as Currency,
    type: "expense" as TransactionType,
    categoryId: expenseCategory?.id || "",
    fromAccountId: primaryAccount?.id || "",
    toAccountId: "",
    ownerUserId: "usr_chufi",
    notes: "",
    ...overrides
  };
}

function toDraft(transaction: Transaction): TransactionDraft {
  return {
    date: transaction.date,
    description: transaction.description,
    amount: transaction.amount,
    currency: transaction.currency,
    type: transaction.type,
    categoryId: transaction.categoryId || "",
    fromAccountId: transaction.fromAccountId || "",
    toAccountId: transaction.toAccountId || "",
    ownerUserId: transaction.ownerUserId || "usr_chufi",
    notes: transaction.notes || ""
  };
}

function formatMoney(amount: number, currency = "EUR") {
  return `${amount.toLocaleString("es-ES", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} ${currency}`;
}

function formatTransactionAmount(transaction: Transaction) {
  const sign = transaction.type === "income" ? "+" : "-";
  return `${sign}${formatMoney(transaction.amount, transaction.currency)}`;
}

function getTransactionStatus(transaction: Transaction) {
  return transaction.notes?.trim() ? "Conciliado" : "Revisar";
}

export function TransactionsPage({ workspaceId }: { workspaceId: string }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionsWorkspaceSummary | null>(
    null
  );
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<TransactionDraft>(
    createTransactionDraft([], [])
  );
  const [editingTransactionId, setEditingTransactionId] = useState("");
  const [editForm, setEditForm] = useState<TransactionDraft>(
    createTransactionDraft([], [])
  );
  const [year, setYear] = useState("2026");
  const [month, setMonth] = useState("");
  const [type, setType] = useState<TransactionType | "">("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [pastedImportText, setPastedImportText] = useState("");
  const [activeImportSource, setActiveImportSource] = useState<
    "file" | "pasted"
  >("file");
  const [importMessage, setImportMessage] = useState("");
  const [importPreview, setImportPreview] =
    useState<TransactionImportPreview | null>(null);
  const [importExecution, setImportExecution] =
    useState<TransactionImportExecutionResult | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  );
  const accountMap = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.name])),
    [accounts]
  );

  const activeFilters = useMemo(
    () => ({
      year: Number(year),
      month: month || undefined,
      type,
      search: search.trim() || undefined,
      categoryId: categoryId || undefined,
      accountId: accountId || undefined
    }),
    [accountId, categoryId, month, search, type, year]
  );

  async function readImportPayload(file: File) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join(
      ""
    );

    return {
      filename: file.name,
      contentBase64: btoa(binary)
    };
  }

  async function buildImportPayload(source: "file" | "pasted") {
    if (source === "pasted") {
      const normalized = pastedImportText.trim();
      if (!normalized) {
        throw new Error("Pega primero una tabla para poder importarla.");
      }
      return {
        workspaceId,
        source,
        filename: "pasted-table.txt",
        pastedText: normalized
      } as const;
    }

    if (!importFile) {
      throw new Error("Selecciona primero un fichero CSV o XLSX.");
    }

    const payload = await readImportPayload(importFile);
    return {
      workspaceId,
      source,
      ...payload
    } as const;
  }

  const reload = () =>
    Promise.all([
      api.transactions(workspaceId, activeFilters),
      api.transactionsSummary(workspaceId, activeFilters),
      api.accounts(workspaceId),
      api.categories(workspaceId)
    ]).then(([nextTransactions, nextSummary, nextAccounts, nextCategories]) => {
      setTransactions(nextTransactions);
      setSummary(nextSummary);
      setAccounts(nextAccounts);
      setCategories(nextCategories);

      setForm((current) =>
        current.categoryId || current.fromAccountId
          ? current
          : createTransactionDraft(nextAccounts, nextCategories)
      );

      if (editingTransactionId) {
        const selected = nextTransactions.find(
          (transaction) => transaction.id === editingTransactionId
        );

        if (selected) {
          setEditForm(toDraft(selected));
        } else {
          setEditingTransactionId("");
          setEditForm(createTransactionDraft(nextAccounts, nextCategories));
        }
      }
    });

  useEffect(() => {
    reload();
  }, [workspaceId, activeFilters]);

  useEffect(() => {
    if (!transactions.length || editingTransactionId) {
      return;
    }

    setEditingTransactionId(transactions[0].id);
    setEditForm(toDraft(transactions[0]));
  }, [transactions, editingTransactionId]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await api.createTransaction({
      ...form,
      workspaceId
    });
    setForm(createTransactionDraft(accounts, categories));
    await reload();
  }

  async function onUpdateTransaction(event: FormEvent) {
    event.preventDefault();
    if (!editingTransactionId) return;
    await api.updateTransaction(workspaceId, editingTransactionId, editForm);
    await reload();
  }

  async function onImportPreview(event: FormEvent, source: "file" | "pasted") {
    event.preventDefault();
    try {
      const payload = await buildImportPayload(source);
      const preview = await api.transactionImportPreview(payload);
      setActiveImportSource(source);
      setImportPreview(preview);
      setImportExecution(null);
      setImportMessage("");
    } catch (error) {
      setImportMessage(
        error instanceof Error
          ? error.message
          : "No se pudo generar la preview."
      );
    }
  }

  async function onImportExecute() {
    try {
      const payload = await buildImportPayload(activeImportSource);
      const result = await api.transactionImportExecute(payload);
      setImportExecution(result);
      await reload();
      const refreshedPreview = await api.transactionImportPreview(payload);
      setImportPreview(refreshedPreview);
      setImportMessage("");
    } catch (error) {
      setImportMessage(
        error instanceof Error
          ? error.message
          : "No se pudo ejecutar la importacion."
      );
    }
  }

  const selectedTransaction = transactions.find(
    (transaction) => transaction.id === editingTransactionId
  );

  const summaryCards = summary
    ? [
        {
          label: "Filas visibles",
          value: String(summary.totals.visibleCount),
          detail: "Movimientos bajo el filtro activo"
        },
        {
          label: "Entradas",
          value: formatMoney(summary.totals.inflowTotal),
          detail: `${summary.totals.incomeCount} ingresos`
        },
        {
          label: "Salidas",
          value: formatMoney(summary.totals.outflowTotal),
          detail: `${summary.totals.expenseCount + summary.totals.transferCount} impactos de salida`,
          tone: "negative" as const
        },
        {
          label: "Pendientes",
          value: String(summary.totals.needsReviewCount),
          detail: "Movimientos sin nota operativa"
        }
      ]
    : [];

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Movimientos"
        title="Mesa operativa de revisión y corrección"
        description="Una sola superficie para revisar contexto, corregir movimientos, importar lotes y seguir el libro diario del workspace activo."
        actions={<div className="pill-static">Contexto {month || year}</div>}
      >
        <div className="inline-meta-list">
          <span>
            {summary?.totals.visibleCount || transactions.length} filas visibles
          </span>
          <span>Importación CSV/XLSX y pegado directo en la misma mesa</span>
          <span>Filtros persistentes por periodo, cuenta y categoría</span>
        </div>
      </PageIntro>

      <SectionCard
        title="Control de revisión"
        subtitle="KPIs operativos y filtros del contexto activo"
      >
        <MetricGrid>
          {summaryCards.map((item) => (
            <MetricCard
              key={item.label}
              label={item.label}
              value={item.value}
              detail={item.detail}
              tone={item.tone}
            />
          ))}
        </MetricGrid>

        <div className="transactions-filter-grid">
          <input
            value={search}
            placeholder="Buscar por descripción o nota"
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            value={year}
            onChange={(event) => setYear(event.target.value)}
          >
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>
          <input
            value={month}
            placeholder="Mes (YYYY-MM)"
            onChange={(event) => setMonth(event.target.value)}
          />
          <select
            value={type}
            onChange={(event) =>
              setType(event.target.value as TransactionType | "")
            }
          >
            <option value="">Todos los tipos</option>
            <option value="expense">Gasto</option>
            <option value="income">Ingreso</option>
            <option value="transfer">Transferencia</option>
            <option value="adjustment">Ajuste</option>
            <option value="saving_contribution">Aporte</option>
          </select>
          <select
            value={accountId}
            onChange={(event) => setAccountId(event.target.value)}
          >
            <option value="">Todas las cuentas</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
      </SectionCard>

      <SectionCard
        title="Importación operativa"
        subtitle="Preview e importación real sin salir del contexto de revisión"
      >
        <form
          className="form-grid"
          onSubmit={(event) => onImportPreview(event, "file")}
        >
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={(event) => setImportFile(event.target.files?.[0] || null)}
          />
          <button type="submit" className="primary-button">
            Preview fichero
          </button>
        </form>

        <form
          className="form-grid import-paste-form"
          onSubmit={(event) => onImportPreview(event, "pasted")}
        >
          <textarea
            className="code-area"
            placeholder="Pega aqui una tabla copiada desde Google Sheets, Excel o cualquier tabla web."
            value={pastedImportText}
            onChange={(event) => setPastedImportText(event.target.value)}
          />
          <button type="submit" className="primary-button">
            Preview pegado
          </button>
        </form>

        {importMessage ? <div className="row-meta">{importMessage}</div> : null}

        {importPreview ? (
          <div className="transactions-import-grid">
            <div className="row-card">
              <div>
                <strong>{importPreview.filename}</strong>
                <div className="row-meta">{importPreview.message}</div>
              </div>
              <div className="status-chip">{importPreview.status}</div>
            </div>
            <div className="row-meta">
              Origen activo:{" "}
              {activeImportSource === "pasted" ? "tabla pegada" : "fichero"}
            </div>
            <div className="row-card">
              <div>
                <strong>Filas detectadas</strong>
                <div className="row-meta">Estimación previa al import real</div>
              </div>
              <div className="row-value">{importPreview.rows}</div>
            </div>
            <div className="row-card">
              <div>
                <strong>Duplicados detectados</strong>
                <div className="row-meta">Resultado actual del preview</div>
              </div>
              <div className="row-value">
                {importPreview.duplicatesDetected}
              </div>
            </div>
            <div className="row-card">
              <div>
                <strong>Filas válidas</strong>
                <div className="row-meta">Listas para importación real</div>
              </div>
              <div className="row-value">{importPreview.validRows.length}</div>
            </div>
            <div className="row-card">
              <div>
                <strong>Errores</strong>
                <div className="row-meta">Filas rechazadas por validación</div>
              </div>
              <div className="row-value">{importPreview.errors.length}</div>
            </div>
            <div className="transactions-import-errors">
              {importPreview.errors.map((error) => (
                <div
                  key={`${error.rowNumber}-${error.message}`}
                  className="row-meta"
                >
                  Fila {error.rowNumber}: {error.message}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="primary-button"
              onClick={onImportExecute}
              disabled={!importPreview.validRows.length}
            >
              Importar filas válidas
            </button>
          </div>
        ) : null}

        {importExecution ? (
          <div className="list-stack">
            <div className="row-card">
              <div>
                <strong>Importación ejecutada</strong>
                <div className="row-meta">{importExecution.message}</div>
              </div>
              <div className="status-chip">{importExecution.status}</div>
            </div>
            <div className="row-card">
              <div>
                <strong>Movimientos creados</strong>
                <div className="row-meta">
                  Persistidos en el workspace activo
                </div>
              </div>
              <div className="row-value">{importExecution.createdCount}</div>
            </div>
            <div className="row-card">
              <div>
                <strong>Batch registrado</strong>
                <div className="row-meta">
                  {importExecution.importBatch.source} ·{" "}
                  {importExecution.importBatch.importedAt}
                </div>
              </div>
              <div className="row-value">
                {importExecution.importBatch.rows}
              </div>
            </div>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Mesa de movimientos"
        subtitle="Revisión densa, selección rápida y corrección con contexto completo"
      >
        <div className="transactions-workspace-layout">
          <div className="table-wrap">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Movimiento</th>
                  <th>Contexto</th>
                  <th>Estado</th>
                  <th>Importe</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    className={
                      transaction.id === editingTransactionId
                        ? "transaction-row selected"
                        : "transaction-row"
                    }
                    onClick={() => {
                      setEditingTransactionId(transaction.id);
                      setEditForm(toDraft(transaction));
                    }}
                  >
                    <td>{transaction.date}</td>
                    <td>
                      <div className="transaction-main-cell">
                        <strong>{transaction.description}</strong>
                        <div className="row-meta">
                          {transaction.type} · propietario{" "}
                          {transaction.ownerUserId || "sin asignar"}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="transaction-main-cell">
                        <strong>
                          {categoryMap.get(transaction.categoryId || "") ||
                            "Sin categoría"}
                        </strong>
                        <div className="row-meta">
                          {accountMap.get(transaction.fromAccountId || "") ||
                            "Sin cuenta origen"}{" "}
                          →{" "}
                          {accountMap.get(transaction.toAccountId || "") ||
                            "Sin cuenta destino"}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-chip ${
                          getTransactionStatus(transaction) === "Conciliado"
                            ? "ready"
                            : "not-ready"
                        }`}
                      >
                        {getTransactionStatus(transaction)}
                      </span>
                    </td>
                    <td className="transaction-amount-cell">
                      {formatTransactionAmount(transaction)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="transactions-side-stack">
            <SectionCard
              title="Editar movimiento"
              subtitle={
                selectedTransaction
                  ? `Ajuste operativo de ${selectedTransaction.description}`
                  : "Selecciona una fila para revisar"
              }
            >
              {selectedTransaction ? (
                <form
                  className="transactions-detail-form"
                  onSubmit={onUpdateTransaction}
                >
                  <input
                    value={editForm.date}
                    onChange={(event) =>
                      setEditForm({ ...editForm, date: event.target.value })
                    }
                  />
                  <input
                    placeholder="Descripción"
                    value={editForm.description}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        description: event.target.value
                      })
                    }
                  />
                  <input
                    type="number"
                    placeholder="Importe"
                    value={editForm.amount}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        amount: Number(event.target.value)
                      })
                    }
                  />
                  <select
                    value={editForm.currency}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        currency: event.target.value as Currency
                      })
                    }
                  >
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                    <option value="ARS">ARS</option>
                  </select>
                  <select
                    value={editForm.type}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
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
                    value={editForm.categoryId}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        categoryId: event.target.value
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
                  <select
                    value={editForm.fromAccountId}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        fromAccountId: event.target.value
                      })
                    }
                  >
                    <option value="">Sin cuenta origen</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editForm.toAccountId}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        toAccountId: event.target.value
                      })
                    }
                  >
                    <option value="">Sin cuenta destino</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Owner user id"
                    value={editForm.ownerUserId}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        ownerUserId: event.target.value
                      })
                    }
                  />
                  <textarea
                    className="code-area transactions-notes-area"
                    placeholder="Nota operativa / motivo de corrección"
                    value={editForm.notes}
                    onChange={(event) =>
                      setEditForm({ ...editForm, notes: event.target.value })
                    }
                  />
                  <button type="submit" className="primary-button">
                    Guardar corrección
                  </button>
                </form>
              ) : (
                <div className="empty-note">
                  No hay un movimiento seleccionado para editar.
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Nuevo movimiento"
              subtitle="Alta rápida sin salir de la mesa operativa"
            >
              <form className="transactions-detail-form" onSubmit={onSubmit}>
                <input
                  value={form.date}
                  onChange={(event) =>
                    setForm({ ...form, date: event.target.value })
                  }
                />
                <input
                  placeholder="Descripción"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
                <input
                  type="number"
                  placeholder="Importe"
                  value={form.amount}
                  onChange={(event) =>
                    setForm({ ...form, amount: Number(event.target.value) })
                  }
                />
                <select
                  value={form.type}
                  onChange={(event) =>
                    setForm({
                      ...form,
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
                  value={form.categoryId}
                  onChange={(event) =>
                    setForm({ ...form, categoryId: event.target.value })
                  }
                >
                  <option value="">Sin categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <select
                  value={form.fromAccountId}
                  onChange={(event) =>
                    setForm({ ...form, fromAccountId: event.target.value })
                  }
                >
                  <option value="">Sin cuenta origen</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
                <select
                  value={form.toAccountId}
                  onChange={(event) =>
                    setForm({ ...form, toAccountId: event.target.value })
                  }
                >
                  <option value="">Sin cuenta destino</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
                <textarea
                  className="code-area transactions-notes-area"
                  placeholder="Nota operativa"
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                />
                <button type="submit" className="primary-button">
                  Guardar movimiento
                </button>
              </form>
            </SectionCard>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
