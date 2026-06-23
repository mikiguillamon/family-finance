import { FormEvent, useEffect, useState } from "react";
import { Budget, Currency, PlanningSummary } from "@family-finance/domain";
import { api } from "../app/api";
import {
  MetricCard,
  MetricGrid,
  PageIntro,
  SectionCard
} from "../components/Ui";

export function BudgetsPage({ workspaceId }: { workspaceId: string }) {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [summary, setSummary] = useState<PlanningSummary | null>(null);
  const [categories, setCategories] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [selectedMonth, setSelectedMonth] = useState("2026-06");
  const [form, setForm] = useState<Omit<Budget, "id" | "workspaceId">>({
    month: "2026-06",
    categoryId: "",
    plannedAmount: 0,
    currency: "EUR" as Currency
  });

  const reload = (month = selectedMonth) =>
    Promise.all([
      api.budgets(workspaceId, month),
      api.planningSummary(workspaceId, month)
    ]).then(([nextBudgets, nextSummary]) => {
      setBudgets(nextBudgets);
      setSummary(nextSummary);
    });

  useEffect(() => {
    reload();
    api.categories(workspaceId).then((items) => {
      setCategories(items);
      if (!form.categoryId && items[0]) {
        setForm((current) => ({ ...current, categoryId: items[0].id }));
      }
    });
  }, [workspaceId, selectedMonth]);

  const totalPlanned = budgets.reduce(
    (sum, budget) => sum + budget.plannedAmount,
    0
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await api.saveBudget({ ...form, month: selectedMonth, workspaceId });
    await reload(selectedMonth);
  }

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Planificación"
        title="Plan mensual, control y cierre esperado"
        description="Hub mensual para decidir cómo cerrar el periodo combinando presupuesto, gasto real y una previsión operativa simple."
        actions={<div className="pill-static">{selectedMonth}</div>}
      >
        <div className="inline-meta-list">
          <span>{budgets.length} partidas visibles</span>
          <span>Total planificado {totalPlanned.toLocaleString("es-ES")}</span>
          <span>Reportes queda como lectura secundaria</span>
        </div>
      </PageIntro>

      {summary ? (
        <SectionCard
          title="Cierre esperado"
          subtitle="Lectura mensual unificada desde el mismo contexto operativo"
        >
          <MetricGrid>
            <MetricCard
              label="Planificado"
              value={summary.totals.plannedTotal.toLocaleString("es-ES")}
              detail="Suma de presupuestos del mes"
            />
            <MetricCard
              label="Real"
              value={summary.totals.actualTotal.toLocaleString("es-ES")}
              detail="Gasto ya ejecutado"
              tone={
                summary.totals.actualTotal > summary.totals.plannedTotal
                  ? "negative"
                  : "neutral"
              }
            />
            <MetricCard
              label="Restante"
              value={summary.totals.remainingBudget.toLocaleString("es-ES")}
              detail="Presupuesto disponible o ya desviado"
              tone={
                summary.totals.remainingBudget < 0 ? "negative" : "positive"
              }
            />
            <MetricCard
              label="Cierre esperado"
              value={summary.totals.projectedClosingExpense.toLocaleString(
                "es-ES"
              )}
              detail={`Flujo neto esperado ${summary.totals.projectedNet.toLocaleString("es-ES")}`}
              tone={summary.totals.projectedNet >= 0 ? "positive" : "negative"}
            />
          </MetricGrid>
        </SectionCard>
      ) : null}

      <SectionCard
        title="Mes operativo"
        subtitle="Un solo contexto para presupuestar, revisar desvíos y estimar cierre"
      >
        <div className="form-grid">
          <input
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
          />
          <div className="row-card">
            <div>
              <strong>Total planificado</strong>
              <div className="row-meta">Suma del mes seleccionado</div>
            </div>
            <div className="row-value">
              {totalPlanned.toLocaleString("es-ES")}
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Nuevo presupuesto"
        subtitle="Control mensual por categoría"
      >
        <form className="form-grid" onSubmit={onSubmit}>
          <input
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
          />
          <select
            value={form.categoryId}
            onChange={(event) =>
              setForm({ ...form, categoryId: event.target.value })
            }
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={form.plannedAmount}
            onChange={(event) =>
              setForm({ ...form, plannedAmount: Number(event.target.value) })
            }
          />
          <button type="submit" className="primary-button">
            Guardar presupuesto
          </button>
        </form>
      </SectionCard>

      <SectionCard
        title="Presupuestos del mes"
        subtitle={`Control por categoría y forecast simple de ${selectedMonth}`}
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mes</th>
                <th>Categoría</th>
                <th>Planificado</th>
                <th>Real</th>
                <th>Variación</th>
                <th>Cierre esperado</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {summary?.categories.map((category) => (
                <tr key={category.categoryId}>
                  <td>{selectedMonth}</td>
                  <td>{category.categoryName}</td>
                  <td>{category.planned.toLocaleString("es-ES")}</td>
                  <td>{category.actual.toLocaleString("es-ES")}</td>
                  <td>{category.variance.toLocaleString("es-ES")}</td>
                  <td>{category.projectedClose.toLocaleString("es-ES")}</td>
                  <td>{category.status}</td>
                </tr>
              )) || null}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
