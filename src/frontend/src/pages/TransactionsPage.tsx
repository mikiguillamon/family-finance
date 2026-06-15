import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Currency,
  Transaction,
  TransactionImportExecutionResult,
  TransactionImportPreview,
  TransactionType
} from "@family-finance/domain";
import { api } from "../app/api";
import { SectionCard } from "../components/Ui";

const defaultForm: Omit<
  Transaction,
  "id" | "createdAt" | "updatedAt" | "workspaceId"
> = {
  date: "2026-06-15",
  description: "",
  amount: 0,
  currency: "EUR" as Currency,
  type: "expense" as TransactionType,
  categoryId: "cat_housing",
  fromAccountId: "acc_santander_chufi",
  toAccountId: "",
  ownerUserId: "usr_chufi",
  notes: ""
};

export function TransactionsPage({ workspaceId }: { workspaceId: string }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [form, setForm] = useState(defaultForm);
  const [editingTransactionId, setEditingTransactionId] = useState("");
  const [editForm, setEditForm] = useState(defaultForm);
  const [year, setYear] = useState("2026");
  const [month, setMonth] = useState("");
  const [type, setType] = useState<TransactionType | "">("");
  const [search, setSearch] = useState("");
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
    api
      .transactions(workspaceId, {
        year: Number(year),
        month: month || undefined,
        type
      })
      .then(setTransactions);

  useEffect(() => {
    reload();
  }, [workspaceId, year, month, type]);

  const visibleTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return transactions;
    }
    return transactions.filter((transaction) =>
      transaction.description.toLowerCase().includes(term)
    );
  }, [search, transactions]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await api.createTransaction({
      ...form,
      workspaceId
    });
    setForm(defaultForm);
    reload();
  }

  async function onUpdateTransaction(event: FormEvent) {
    event.preventDefault();
    if (!editingTransactionId) return;
    await api.updateTransaction(workspaceId, editingTransactionId, editForm);
    setEditingTransactionId("");
    setEditForm(defaultForm);
    reload();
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

  return (
    <div className="page-stack">
      <SectionCard
        title="Nuevo movimiento"
        subtitle="Alta rápida de ingresos, gastos o transferencias"
      >
        <form className="form-grid" onSubmit={onSubmit}>
          <input
            value={form.date}
            onChange={(event) => setForm({ ...form, date: event.target.value })}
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
                type: event.target.value as Transaction["type"]
              })
            }
          >
            <option value="expense">Gasto</option>
            <option value="income">Ingreso</option>
            <option value="transfer">Transferencia</option>
          </select>
          <button type="submit" className="primary-button">
            Guardar movimiento
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Editar movimiento"
        subtitle="Ajuste operativo de registros existentes"
      >
        <form className="form-grid" onSubmit={onUpdateTransaction}>
          <input
            value={editForm.date}
            onChange={(event) =>
              setEditForm({ ...editForm, date: event.target.value })
            }
            disabled={!editingTransactionId}
          />
          <input
            placeholder="Descripción"
            value={editForm.description}
            onChange={(event) =>
              setEditForm({ ...editForm, description: event.target.value })
            }
            disabled={!editingTransactionId}
          />
          <input
            type="number"
            placeholder="Importe"
            value={editForm.amount}
            onChange={(event) =>
              setEditForm({ ...editForm, amount: Number(event.target.value) })
            }
            disabled={!editingTransactionId}
          />
          <select
            value={editForm.type}
            onChange={(event) =>
              setEditForm({
                ...editForm,
                type: event.target.value as Transaction["type"]
              })
            }
            disabled={!editingTransactionId}
          >
            <option value="expense">Gasto</option>
            <option value="income">Ingreso</option>
            <option value="transfer">Transferencia</option>
          </select>
          <button
            type="submit"
            className="primary-button"
            disabled={!editingTransactionId}
          >
            Guardar cambios
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Preview de importación"
        subtitle="Preview e importación real de CSV/XLSX o tabla pegada"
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
          <div className="list-stack">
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
            {importPreview.errors.map((error) => (
              <div
                key={`${error.rowNumber}-${error.message}`}
                className="row-meta"
              >
                Fila {error.rowNumber}: {error.message}
              </div>
            ))}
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
        title="Libro de movimientos"
        subtitle="Vista consolidada por workspace"
      >
        <div className="filter-grid">
          <input
            value={search}
            placeholder="Buscar por descripción"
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
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Descripción</th>
                <th>Tipo</th>
                <th>Importe</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {visibleTransactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td>{transaction.date}</td>
                  <td>{transaction.description}</td>
                  <td>{transaction.type}</td>
                  <td>{transaction.amount.toLocaleString("es-ES")}</td>
                  <td>
                    <button
                      type="button"
                      className="pill-button"
                      onClick={() => {
                        setEditingTransactionId(transaction.id);
                        setEditForm({
                          date: transaction.date,
                          description: transaction.description,
                          amount: transaction.amount,
                          currency: transaction.currency,
                          type: transaction.type,
                          categoryId: transaction.categoryId || "cat_housing",
                          fromAccountId: transaction.fromAccountId || "",
                          toAccountId: transaction.toAccountId || "",
                          ownerUserId: transaction.ownerUserId || "usr_chufi",
                          notes: transaction.notes || ""
                        });
                      }}
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
