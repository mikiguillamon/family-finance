import { useEffect, useState } from "react";
import { Currency, ExecutiveHomeSummary } from "@family-finance/domain";
import { Bar, Doughnut } from "react-chartjs-2";
import { Link } from "react-router-dom";
import { api } from "../app/api";
import {
  MetricCard,
  MetricGrid,
  PageIntro,
  QuickActionLink,
  SectionCard
} from "../components/Ui";

const defaultMonth = new Date().toISOString().slice(0, 7);

function formatAmount(amount: number, currency: Currency) {
  return amount.toLocaleString("es-ES", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  });
}

export function DashboardPage({ workspaceId }: { workspaceId: string }) {
  const [currency, setCurrency] = useState<Currency>("EUR");
  const [year, setYear] = useState("2026");
  const [month, setMonth] = useState(defaultMonth);
  const [summary, setSummary] = useState<ExecutiveHomeSummary | null>(null);

  useEffect(() => {
    api
      .dashboardHome(workspaceId, currency, Number(year), month)
      .then(setSummary);
  }, [workspaceId, currency, year, month]);

  if (!summary) {
    return <div className="panel-loading">Cargando inicio ejecutivo...</div>;
  }

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Inicio"
        title="Cómo está hoy la familia"
        description="Liquidez, ritmo del mes y objetivos en una sola lectura. Diseñado para abrir la app y decidir rápido dónde actuar."
        actions={
          <div className="home-controls">
            <label className="field-stack compact-field">
              <span>Año</span>
              <input
                value={year}
                onChange={(event) => setYear(event.target.value)}
              />
            </label>
            <label className="field-stack compact-field">
              <span>Mes operativo</span>
              <input
                type="month"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
              />
            </label>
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
        <div className="inline-meta-list">
          <span>{summary.workspace.name}</span>
          <span>Patrimonio líquido y caja del periodo</span>
          <span>Contexto: {summary.month}</span>
        </div>
      </PageIntro>

      <SectionCard
        title="Lectura ejecutiva"
        subtitle="Las señales que deberían condicionar tu siguiente decisión"
      >
        <MetricGrid>
          {summary.heroMetrics.map((metric) => (
            <MetricCard key={metric.label} {...metric} />
          ))}
        </MetricGrid>
      </SectionCard>

      <section className="executive-hero">
        <article className="executive-insight">
          <div className="page-eyebrow">Insight del periodo</div>
          <h2>{summary.insight.title}</h2>
          <p>{summary.insight.body}</p>
          <div className="executive-inline-stats">
            <span>
              {summary.runwayMonths === null
                ? "Runway no disponible"
                : `Runway estimado: ${summary.runwayMonths} meses`}
            </span>
            <span>{summary.alerts.length} alertas activas</span>
            <span>{summary.goals.length} metas destacadas</span>
          </div>
        </article>

        <article className="executive-alerts-card">
          <div className="section-title">Alertas y foco</div>
          <div className="section-subtitle">
            Qué revisar primero para evitar tensión de caja o pérdida de ritmo
          </div>
          <div className="list-stack executive-alert-list">
            {summary.alerts.length ? (
              summary.alerts.map((alert, index) => (
                <Link
                  key={`${alert.route}-${index.toString()}`}
                  to={alert.route}
                  className={`executive-alert-item ${alert.severity}`}
                >
                  <div className="executive-alert-title">{alert.title}</div>
                  <div className="executive-alert-copy">{alert.message}</div>
                </Link>
              ))
            ) : (
              <div className="empty-note">
                Sin alertas críticas. Puedes usar el periodo para reforzar
                ahorro o revisar metas.
              </div>
            )}
          </div>
        </article>
      </section>

      <div className="two-column executive-chart-grid">
        <SectionCard
          title="Evolución mensual de caja neta"
          subtitle="Cómo se comporta el flujo a lo largo del año activo"
        >
          <div className="chart-frame executive-chart-frame">
            <Bar
              data={{
                labels: summary.monthlyCashTrend.map((item) =>
                  item.month.slice(5)
                ),
                datasets: [
                  {
                    label: "Flujo neto",
                    data: summary.monthlyCashTrend.map((item) => item.net),
                    backgroundColor: summary.monthlyCashTrend.map((item) =>
                      item.net >= 0 ? "#5aaa7a" : "#e07070"
                    )
                  }
                ]
              }}
              options={{ responsive: true, maintainAspectRatio: false }}
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Composición de liquidez"
          subtitle="Dónde está el dinero hoy dentro del grupo"
        >
          <div className="chart-frame executive-chart-frame">
            <Doughnut
              data={{
                labels: summary.liquidityByAccount.map(
                  (item) => item.accountName
                ),
                datasets: [
                  {
                    data: summary.liquidityByAccount.map((item) => item.amount),
                    backgroundColor: [
                      "#25243a",
                      "#b78f58",
                      "#5aaa7a",
                      "#3a6bc4",
                      "#e07070",
                      "#9d8c72"
                    ]
                  }
                ]
              }}
              options={{ responsive: true, maintainAspectRatio: false }}
            />
          </div>
        </SectionCard>
      </div>

      <div className="two-column executive-detail-grid">
        <SectionCard
          title="Mapa de liquidez"
          subtitle="Participación de cada cuenta dentro de la caja actual"
        >
          <div className="list-stack">
            {summary.liquidityByAccount.map((item) => (
              <article
                key={item.accountId}
                className="row-card executive-liquidity-row"
              >
                <div>
                  <div className="goal-name">{item.accountName}</div>
                  <div className="row-meta">
                    {item.liquidityType} · {item.currency}
                  </div>
                </div>
                <div className="executive-liquidity-values">
                  <div className="row-value">
                    {formatAmount(item.amount, item.currency)}
                  </div>
                  <div className="row-meta">{item.sharePercent}% del total</div>
                </div>
              </article>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Metas con narrativa"
          subtitle="Progreso visible para enlazar caja diaria con patrimonio"
        >
          <div className="goal-grid executive-goal-grid">
            {summary.goals.map((goal) => (
              <article key={goal.id} className="goal-card executive-goal-card">
                <div className="goal-card-head">
                  <div className="goal-name">{goal.name}</div>
                  <div className="status-badge">{goal.etaLabel}</div>
                </div>
                <div className="goal-amount">
                  {formatAmount(goal.currentAmount, goal.currency)}
                </div>
                <div className="row-meta">
                  de {formatAmount(goal.targetAmount, goal.currency)} objetivo
                </div>
                <div className="progress-rail">
                  <div
                    className="progress-fill"
                    style={{ width: `${goal.progressPercent}%` }}
                  />
                </div>
                <div className="goal-foot">
                  <span>{goal.progressPercent}% completado</span>
                  <span>
                    Ritmo objetivo{" "}
                    {formatAmount(
                      goal.monthlyContributionTarget,
                      goal.currency
                    )}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Siguientes acciones"
        subtitle="Puertas rápidas a las superficies donde tomar la decisión"
      >
        <div className="quick-link-grid">
          <Link to="/tesoreria" className="quick-link-anchor">
            <QuickActionLink
              title="Ir a Tesorería"
              description="Corrige saldos base, ajusta discrepancias y revisa el ledger por cuenta."
            />
          </Link>
          <Link to="/planificacion" className="quick-link-anchor">
            <QuickActionLink
              title="Ir a Planificación"
              description="Controla desvíos de gasto y cómo impactan en el cierre del mes."
            />
          </Link>
          <Link to="/patrimonio" className="quick-link-anchor">
            <QuickActionLink
              title="Ir a Patrimonio"
              description="Usa la caja disponible para reforzar metas y progreso financiero."
            />
          </Link>
        </div>
      </SectionCard>
    </div>
  );
}
