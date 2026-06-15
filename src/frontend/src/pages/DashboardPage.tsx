import { useEffect, useState } from "react";
import { Currency, DashboardSummary } from "@family-finance/domain";
import { Bar, Doughnut } from "react-chartjs-2";
import { api } from "../app/api";
import { MetricCard, MetricGrid, SectionCard } from "../components/Ui";

export function DashboardPage({ workspaceId }: { workspaceId: string }) {
  const [currency, setCurrency] = useState<Currency>("EUR");
  const [year, setYear] = useState("2026");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    api.dashboard(workspaceId, currency, Number(year)).then(setSummary);
  }, [workspaceId, currency, year]);

  if (!summary)
    return <div className="panel-loading">Cargando dashboard...</div>;

  return (
    <div className="page-stack">
      <SectionCard
        title="Resumen anual"
        subtitle="KPIs, ahorro neto y visión consolidada"
        actions={
          <div className="page-stack">
            <input
              value={year}
              onChange={(event) => setYear(event.target.value)}
            />
            <div className="pill-group">
              {summary.availableCurrencies.map((item) => (
                <button
                  key={item}
                  className={`pill-button${item === currency ? " active" : ""}`}
                  onClick={() => setCurrency(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        }
      >
        <MetricGrid>
          {summary.metrics.map((metric) => (
            <MetricCard key={metric.label} {...metric} />
          ))}
        </MetricGrid>
      </SectionCard>

      <div className="two-column">
        <SectionCard
          title="Flujo mensual"
          subtitle="Ingresos, gastos y ahorro por mes"
        >
          <Bar
            data={{
              labels: summary.monthly.map((item) => item.month.slice(5)),
              datasets: [
                {
                  label: "Ingresos",
                  data: summary.monthly.map((item) => item.income),
                  backgroundColor: "#3a6bc4"
                },
                {
                  label: "Gastos",
                  data: summary.monthly.map((item) => item.expense),
                  backgroundColor: "#e07070"
                },
                {
                  label: "Ahorro",
                  data: summary.monthly.map((item) => item.saving),
                  backgroundColor: "#5aaa7a"
                }
              ]
            }}
            options={{ responsive: true, maintainAspectRatio: false }}
          />
        </SectionCard>

        <SectionCard
          title="Gasto por categoría"
          subtitle="Breakdown de los principales gastos"
        >
          <Doughnut
            data={{
              labels: summary.spendingByCategory.map((item) => item.category),
              datasets: [
                {
                  data: summary.spendingByCategory.map((item) => item.amount),
                  backgroundColor: [
                    "#3a6bc4",
                    "#5aaa7a",
                    "#f4a94e",
                    "#b06fc4",
                    "#e07070"
                  ]
                }
              ]
            }}
            options={{ responsive: true, maintainAspectRatio: false }}
          />
        </SectionCard>
      </div>

      <div className="two-column">
        <SectionCard
          title="Ahorros por moneda"
          subtitle="Cajas consolidadas por moneda"
        >
          <div className="list-stack">
            {summary.savingsByCurrency.map((balance) => (
              <div key={balance.currency} className="row-card">
                <div>
                  <strong>{balance.currency}</strong>
                  <div className="row-meta">
                    {balance.accountNames.join(" · ")}
                  </div>
                </div>
                <div className="row-value">
                  {balance.amount.toLocaleString("es-ES")}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Metas activas"
          subtitle="Visibilidad rápida del progreso"
        >
          <div className="list-stack">
            {summary.goals.map((goal) => {
              const progress = Math.min(
                100,
                Math.round((goal.currentAmount / goal.targetAmount) * 100)
              );
              return (
                <div key={goal.id} className="goal-row">
                  <div className="goal-row-head">
                    <span>{goal.name}</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="progress-rail">
                    <div
                      className="progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
