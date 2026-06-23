import { useEffect, useState } from "react";
import { AnnualReport, MonthlyReport } from "@family-finance/domain";
import { api } from "../app/api";
import {
  MetricCard,
  MetricGrid,
  PageIntro,
  SectionCard
} from "../components/Ui";

export function ReportsPage({ workspaceId }: { workspaceId: string }) {
  const [report, setReport] = useState<AnnualReport | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(
    null
  );
  const [year, setYear] = useState("2026");
  const [month, setMonth] = useState("2026-06");

  useEffect(() => {
    api.annualReport(workspaceId, Number(year)).then(setReport);
  }, [workspaceId, year]);

  useEffect(() => {
    api.monthlyReport(workspaceId, month).then(setMonthlyReport);
  }, [workspaceId, month]);

  if (!report || !monthlyReport)
    return <div className="panel-loading">Cargando reportes...</div>;

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Analítica"
        title="Lectura secundaria y comparativa"
        description="Vista analítica de apoyo para entender totales y tendencias fuera del flujo operativo principal, que ahora vive en Planificación."
        actions={<div className="pill-static">Año {year}</div>}
      >
        <div className="inline-meta-list">
          <span>Ruta secundaria</span>
          <span>{month}</span>
          <span>Plan vs real mensual principal en Planificación</span>
        </div>
      </PageIntro>

      <SectionCard
        title="Reporte anual"
        subtitle="Totales y seguimiento mensual"
      >
        <div className="form-grid">
          <input
            value={year}
            onChange={(event) => setYear(event.target.value)}
          />
        </div>
        <MetricGrid>
          <MetricCard
            label="Ingresos"
            value={report.totals.income.toLocaleString("es-ES")}
          />
          <MetricCard
            label="Gastos"
            value={report.totals.expense.toLocaleString("es-ES")}
          />
          <MetricCard
            label="Ahorro"
            value={report.totals.saving.toLocaleString("es-ES")}
            tone={report.totals.saving >= 0 ? "positive" : "negative"}
          />
        </MetricGrid>
      </SectionCard>

      <SectionCard
        title="Desglose mensual"
        subtitle="Base para tendencias, alertas y snapshots"
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mes</th>
                <th>Ingresos</th>
                <th>Gastos</th>
                <th>Ahorro</th>
              </tr>
            </thead>
            <tbody>
              {report.months.map((month) => (
                <tr key={month.month}>
                  <td>{month.month}</td>
                  <td>{month.income.toLocaleString("es-ES")}</td>
                  <td>{month.expense.toLocaleString("es-ES")}</td>
                  <td>{month.saving.toLocaleString("es-ES")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        title="Reporte mensual"
        subtitle="Apoyo analítico del mes seleccionado"
      >
        <div className="form-grid">
          <input
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          />
        </div>
        <MetricGrid>
          <MetricCard
            label="Ingresos"
            value={monthlyReport.income.toLocaleString("es-ES")}
          />
          <MetricCard
            label="Gastos"
            value={monthlyReport.expense.toLocaleString("es-ES")}
          />
          <MetricCard
            label="Ahorro"
            value={monthlyReport.saving.toLocaleString("es-ES")}
            tone={monthlyReport.saving >= 0 ? "positive" : "negative"}
          />
        </MetricGrid>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Categoría</th>
                <th>Planificado</th>
                <th>Real</th>
              </tr>
            </thead>
            <tbody>
              {monthlyReport.budgets.map((budget) => (
                <tr key={budget.category}>
                  <td>{budget.category}</td>
                  <td>{budget.planned.toLocaleString("es-ES")}</td>
                  <td>{budget.actual.toLocaleString("es-ES")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
