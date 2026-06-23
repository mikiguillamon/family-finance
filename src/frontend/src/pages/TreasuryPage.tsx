import { useEffect, useState } from "react";
import { AccountLedgerEntry, TreasurySummary } from "@family-finance/domain";
import { Link } from "react-router-dom";
import { api } from "../app/api";
import {
  MetricCard,
  PageIntro,
  QuickActionLink,
  SectionCard
} from "../components/Ui";

const defaultMonth = new Date().toISOString().slice(0, 7);

function formatAmount(amount: number, currency = "EUR") {
  return amount.toLocaleString("es-ES", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  });
}

function formatSignedAmount(amount: number, currency = "EUR") {
  const prefix = amount > 0 ? "+" : "";
  return `${prefix}${formatAmount(amount, currency)}`;
}

function toneFromAmount(amount: number) {
  if (amount > 0) return "positive" as const;
  if (amount < 0) return "negative" as const;
  return "neutral" as const;
}

function entryMeta(entry: AccountLedgerEntry) {
  if (entry.kind === "opening_balance") {
    return "Base operativa";
  }

  if (entry.kind === "adjustment") {
    return "Ajuste manual";
  }

  if (entry.counterpartyAccountName) {
    return `${entry.transactionType} · ${entry.counterpartyAccountName}`;
  }

  return entry.transactionType || "movimiento";
}

export function TreasuryPage({ workspaceId }: { workspaceId: string }) {
  const [month, setMonth] = useState(defaultMonth);
  const [summary, setSummary] = useState<TreasurySummary | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [ledger, setLedger] = useState<Awaited<
    ReturnType<typeof api.treasuryLedger>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [error, setError] = useState("");
  const [openingForm, setOpeningForm] = useState({
    openingBalance: "0",
    openingBalanceDate: `${defaultMonth}-01`
  });
  const [adjustmentForm, setAdjustmentForm] = useState({
    date: `${defaultMonth}-01`,
    amount: "0",
    reason: "",
    notes: ""
  });
  const [mutationError, setMutationError] = useState("");
  const [savingOpening, setSavingOpening] = useState(false);
  const [savingAdjustment, setSavingAdjustment] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .treasurySummary(workspaceId, month)
      .then((nextSummary) => {
        if (cancelled) return;
        setSummary(nextSummary);
        setSelectedAccountId((current) => {
          if (
            current &&
            nextSummary.accounts.some((item) => item.account.id === current)
          ) {
            return current;
          }
          return nextSummary.accounts[0]?.account.id || "";
        });
      })
      .catch((currentError: Error) => {
        if (cancelled) return;
        setError(currentError.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId, month]);

  useEffect(() => {
    if (!selectedAccountId) {
      setLedger(null);
      return;
    }

    let cancelled = false;
    setLedgerLoading(true);
    setMutationError("");

    api
      .treasuryLedger(workspaceId, selectedAccountId, month)
      .then((nextLedger) => {
        if (cancelled) return;
        setLedger(nextLedger);
        setOpeningForm({
          openingBalance: String(nextLedger.openingBalance),
          openingBalanceDate: nextLedger.openingBalanceDate
        });
        setAdjustmentForm((current) => ({
          ...current,
          date: `${month}-01`
        }));
      })
      .catch((currentError: Error) => {
        if (cancelled) return;
        setMutationError(currentError.message);
      })
      .finally(() => {
        if (!cancelled) setLedgerLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId, selectedAccountId, month]);

  async function handleOpeningBalanceSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ledger) return;

    setSavingOpening(true);
    setMutationError("");

    try {
      const result = await api.updateAccountOpeningBalance(
        workspaceId,
        ledger.account.id,
        Number(openingForm.openingBalance),
        openingForm.openingBalanceDate,
        month
      );
      setSummary(result.summary);
      setLedger(result.ledger);
    } catch (currentError) {
      setMutationError(
        currentError instanceof Error
          ? currentError.message
          : "No se pudo actualizar el saldo inicial."
      );
    } finally {
      setSavingOpening(false);
    }
  }

  async function handleAdjustmentSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ledger) return;

    setSavingAdjustment(true);
    setMutationError("");

    try {
      const result = await api.createAccountAdjustment(
        workspaceId,
        ledger.account.id,
        {
          date: adjustmentForm.date,
          amount: Number(adjustmentForm.amount),
          reason: adjustmentForm.reason,
          notes: adjustmentForm.notes
        },
        month
      );
      setSummary(result.summary);
      setLedger(result.ledger);
      setAdjustmentForm({
        date: `${month}-01`,
        amount: "0",
        reason: "",
        notes: ""
      });
    } catch (currentError) {
      setMutationError(
        currentError instanceof Error
          ? currentError.message
          : "No se pudo registrar el ajuste."
      );
    } finally {
      setSavingAdjustment(false);
    }
  }

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Tesorería"
        title="Caja, cuentas y reconciliación ligera"
        description="Lee el dinero disponible como una operación diaria: saldo base, entradas, salidas, ajustes y rastro por cuenta en el mismo espacio."
        actions={
          <div className="treasury-toolbar">
            <label className="field-stack compact-field">
              <span>Periodo operativo</span>
              <input
                type="month"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
              />
            </label>
            <div className="pill-static">
              {summary?.accounts.length || 0} cuentas activas
            </div>
          </div>
        }
      >
        <div className="inline-meta-list">
          <span>Saldo inicial + movimientos + ajustes = saldo actual</span>
          <span>Detalle por cuenta sin salir de la vista</span>
          <span>Periodo actual: {month}</span>
        </div>
      </PageIntro>

      {error ? <div className="error-banner">{error}</div> : null}

      <SectionCard
        title="Radar de caja"
        subtitle="Visión rápida para saber cuánto dinero tienes y cómo se mueve este mes"
      >
        <div className="metric-grid">
          <MetricCard
            label="Caja actual"
            value={formatAmount(
              summary?.totals.currentBalance || 0,
              summary?.workspace.baseCurrency || "EUR"
            )}
            detail="Saldo calculado agregado en moneda base"
          />
          <MetricCard
            label="Entradas del mes"
            value={formatAmount(
              summary?.totals.monthInflow || 0,
              summary?.workspace.baseCurrency || "EUR"
            )}
            detail={month}
            tone="positive"
          />
          <MetricCard
            label="Salidas del mes"
            value={formatAmount(
              summary?.totals.monthOutflow || 0,
              summary?.workspace.baseCurrency || "EUR"
            )}
            detail={month}
            tone="negative"
          />
          <MetricCard
            label="Variación neta"
            value={formatSignedAmount(
              summary?.totals.monthDelta || 0,
              summary?.workspace.baseCurrency || "EUR"
            )}
            detail="Entradas menos salidas del periodo"
            tone={toneFromAmount(summary?.totals.monthDelta || 0)}
          />
        </div>
      </SectionCard>

      <div className="two-column treasury-top-grid">
        <SectionCard
          title="Cuentas operativas"
          subtitle="Selecciona una caja para revisar su saldo y su trazabilidad"
        >
          <div className="account-grid treasury-account-grid">
            {summary?.accounts.map((item) => (
              <button
                key={item.account.id}
                type="button"
                className={`account-card treasury-account-card ${
                  selectedAccountId === item.account.id ? "active" : ""
                }`}
                onClick={() => setSelectedAccountId(item.account.id)}
              >
                <div className="account-card-head">
                  <div>
                    <div className="account-card-name">{item.account.name}</div>
                    <div className="row-meta">
                      {item.account.type} · {item.account.liquidityType} ·{" "}
                      {item.account.currency}
                    </div>
                    <div className="row-meta">
                      Base{" "}
                      {formatAmount(
                        item.account.openingBalance,
                        item.account.currency
                      )}{" "}
                      desde {item.account.openingBalanceDate}
                    </div>
                  </div>
                  <div className="account-card-balance">
                    {formatAmount(
                      item.calculatedBalance,
                      item.account.currency
                    )}
                  </div>
                </div>
                <div className="treasury-account-foot">
                  <span>
                    {formatAmount(item.monthInflow, item.account.currency)}{" "}
                    entradas
                  </span>
                  <span>
                    {formatAmount(item.monthOutflow, item.account.currency)}{" "}
                    salidas
                  </span>
                  <span
                    className={`delta-chip ${toneFromAmount(item.monthDelta)}`}
                  >
                    {formatSignedAmount(item.monthDelta, item.account.currency)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Liquidez y alertas"
          subtitle="Señales rápidas para priorizar revisión y conciliación"
        >
          <div className="list-stack">
            <div className="row-card treasury-balance-row">
              <div>
                <div className="section-subtitle">Composición por moneda</div>
                <div className="inline-meta-list">
                  {summary?.balancesByCurrency.map((item) => (
                    <span key={item.currency}>
                      {item.currency}:{" "}
                      {formatAmount(item.amount, item.currency)} en{" "}
                      {item.accountCount} cuenta(s)
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {summary?.alerts.length ? (
              summary.alerts.map((alert, index) => (
                <article
                  key={`${alert.accountId || "global"}-${index.toString()}`}
                  className={`treasury-alert ${alert.severity}`}
                >
                  <div className="treasury-alert-label">
                    {alert.severity === "warning" ? "Atención" : "Seguimiento"}
                  </div>
                  <div>{alert.message}</div>
                </article>
              ))
            ) : (
              <div className="empty-note">
                Sin alertas relevantes para {month}. La tesorería está estable.
              </div>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Ledger de cuenta"
        subtitle="Timeline operativo con saldo inicial, movimientos y ajustes"
        actions={
          ledger ? (
            <div className="pill-group">
              <div className="pill-static">
                Balance actual{" "}
                {formatAmount(
                  ledger.currentCalculatedBalance,
                  ledger.account.currency
                )}
              </div>
              <div className="pill-static">
                Neto mes{" "}
                {formatSignedAmount(ledger.monthDelta, ledger.account.currency)}
              </div>
            </div>
          ) : null
        }
      >
        {ledgerLoading ? (
          <div className="empty-note">Cargando ledger...</div>
        ) : null}

        {!ledgerLoading && ledger ? (
          <div className="ledger-layout">
            <div className="ledger-summary">
              <div className="metric-grid treasury-ledger-metrics">
                <MetricCard
                  label="Saldo inicial"
                  value={formatAmount(
                    ledger.openingBalance,
                    ledger.account.currency
                  )}
                  detail={ledger.openingBalanceDate}
                />
                <MetricCard
                  label="Entradas del mes"
                  value={formatAmount(
                    ledger.monthInflow,
                    ledger.account.currency
                  )}
                  detail={month}
                  tone="positive"
                />
                <MetricCard
                  label="Salidas del mes"
                  value={formatAmount(
                    ledger.monthOutflow,
                    ledger.account.currency
                  )}
                  detail={month}
                  tone="negative"
                />
                <MetricCard
                  label="Ajustes acumulados"
                  value={formatSignedAmount(
                    ledger.adjustmentDelta,
                    ledger.account.currency
                  )}
                  detail="Desde el saldo inicial"
                  tone={toneFromAmount(ledger.adjustmentDelta)}
                />
              </div>

              <div className="ledger-list">
                {ledger.entries.map((entry) => (
                  <article key={entry.id} className="ledger-entry">
                    <div className="ledger-entry-date">{entry.date}</div>
                    <div className="ledger-entry-body">
                      <div className="ledger-entry-title">{entry.label}</div>
                      <div className="ledger-entry-meta">
                        {entryMeta(entry)}
                      </div>
                      {entry.notes ? (
                        <div className="ledger-entry-notes">{entry.notes}</div>
                      ) : null}
                    </div>
                    <div className="ledger-entry-amounts">
                      <div className={`ledger-entry-amount ${entry.direction}`}>
                        {entry.kind === "opening_balance"
                          ? formatAmount(entry.amount, ledger.account.currency)
                          : formatSignedAmount(
                              entry.amount,
                              ledger.account.currency
                            )}
                      </div>
                      <div className="ledger-entry-balance">
                        {formatAmount(
                          entry.runningBalance,
                          ledger.account.currency
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="ledger-actions">
              <form
                className="section-card nested-card"
                onSubmit={handleOpeningBalanceSubmit}
              >
                <div className="section-title">Editar saldo inicial</div>
                <div className="section-subtitle">
                  Mueve la base operativa sin ir a configuración.
                </div>
                <div className="field-stack">
                  <span>Fecha base</span>
                  <input
                    type="date"
                    value={openingForm.openingBalanceDate}
                    onChange={(event) =>
                      setOpeningForm((current) => ({
                        ...current,
                        openingBalanceDate: event.target.value
                      }))
                    }
                  />
                </div>
                <div className="field-stack">
                  <span>Saldo inicial</span>
                  <input
                    type="number"
                    step="0.01"
                    value={openingForm.openingBalance}
                    onChange={(event) =>
                      setOpeningForm((current) => ({
                        ...current,
                        openingBalance: event.target.value
                      }))
                    }
                  />
                </div>
                <button className="primary-button" disabled={savingOpening}>
                  {savingOpening ? "Guardando..." : "Guardar saldo inicial"}
                </button>
              </form>

              <form
                className="section-card nested-card"
                onSubmit={handleAdjustmentSubmit}
              >
                <div className="section-title">Registrar ajuste</div>
                <div className="section-subtitle">
                  Corrige desfases, redondeos o saldos heredados.
                </div>
                <div className="field-stack">
                  <span>Fecha</span>
                  <input
                    type="date"
                    value={adjustmentForm.date}
                    onChange={(event) =>
                      setAdjustmentForm((current) => ({
                        ...current,
                        date: event.target.value
                      }))
                    }
                  />
                </div>
                <div className="field-stack">
                  <span>Importe</span>
                  <input
                    type="number"
                    step="0.01"
                    value={adjustmentForm.amount}
                    onChange={(event) =>
                      setAdjustmentForm((current) => ({
                        ...current,
                        amount: event.target.value
                      }))
                    }
                  />
                </div>
                <div className="field-stack">
                  <span>Motivo</span>
                  <input
                    value={adjustmentForm.reason}
                    onChange={(event) =>
                      setAdjustmentForm((current) => ({
                        ...current,
                        reason: event.target.value
                      }))
                    }
                    placeholder="Regularización, saldo heredado, conciliación..."
                  />
                </div>
                <div className="field-stack">
                  <span>Notas</span>
                  <textarea
                    className="code-area"
                    value={adjustmentForm.notes}
                    onChange={(event) =>
                      setAdjustmentForm((current) => ({
                        ...current,
                        notes: event.target.value
                      }))
                    }
                    placeholder="Contexto opcional para el ajuste"
                  />
                </div>
                <button className="primary-button" disabled={savingAdjustment}>
                  {savingAdjustment ? "Guardando..." : "Registrar ajuste"}
                </button>
              </form>

              {mutationError ? (
                <div className="error-banner compact-error">
                  {mutationError}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Acciones relacionadas"
        subtitle="Atajos para seguir operando sobre el mismo contexto financiero"
      >
        <div className="quick-link-grid">
          <Link to="/movimientos" className="quick-link-anchor">
            <QuickActionLink
              title="Ir a movimientos"
              description="Revisa el libro operativo, corrige cuentas y lanza importaciones."
            />
          </Link>
          <Link to="/planificacion" className="quick-link-anchor">
            <QuickActionLink
              title="Cruzar con planificación"
              description="Compara el flujo del mes con presupuestos y desvíos."
            />
          </Link>
          <Link to="/patrimonio" className="quick-link-anchor">
            <QuickActionLink
              title="Ver impacto en patrimonio"
              description="Usa la caja actual para interpretar ahorro, metas y progreso."
            />
          </Link>
        </div>
      </SectionCard>

      {loading ? (
        <div className="empty-note">Actualizando tesorería...</div>
      ) : null}
    </div>
  );
}
