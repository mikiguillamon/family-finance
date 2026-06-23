import { FormEvent, useEffect, useState } from "react";
import { Budget, Currency } from "@family-finance/domain";
import { api } from "../app/api";
import { PageIntro, SectionCard } from "../components/Ui";

export function BudgetsPage({ workspaceId }: { workspaceId: string }) {
  const [budgets, setBudgets] = useState<Budget[]>([]);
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
    api.budgets(workspaceId, month).then(setBudgets);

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
    reload(selectedMonth);
  }

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Planificación"
        title="Plan mensual y control por categoría"
        description="Superficie temporal para conectar presupuesto y gasto real mientras se construye el forecast completo."
        actions={<div className="pill-static">{selectedMonth}</div>}
      >
        <div className="inline-meta-list">
          <span>{budgets.length} partidas visibles</span>
          <span>Total planificado {totalPlanned.toLocaleString("es-ES")}</span>
        </div>
      </PageIntro>

      <SectionCard
        title="Mes operativo"
        subtitle="Filtro activo para crear y revisar presupuestos"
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
        subtitle={`Base para comparativas plan vs real de ${selectedMonth}`}
      >
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mes</th>
                <th>Categoría</th>
                <th>Planificado</th>
              </tr>
            </thead>
            <tbody>
              {budgets.map((budget) => (
                <tr key={budget.id}>
                  <td>{budget.month}</td>
                  <td>
                    {categories.find(
                      (category) => category.id === budget.categoryId
                    )?.name || budget.categoryId}
                  </td>
                  <td>{budget.plannedAmount.toLocaleString("es-ES")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
