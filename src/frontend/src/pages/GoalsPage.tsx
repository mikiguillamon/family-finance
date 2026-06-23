import { FormEvent, useEffect, useMemo, useState } from "react";
import { Goal, GoalContribution } from "@family-finance/domain";
import { api } from "../app/api";
import { PageIntro, SectionCard } from "../components/Ui";

const emptyGoal = {
  name: "",
  targetAmount: 0,
  currentAmount: 0,
  monthlyContributionTarget: 0,
  currency: "EUR",
  liquidityType: "inmediata",
  description: "",
  status: "active"
} as Omit<Goal, "id" | "workspaceId">;

export function GoalsPage({ workspaceId }: { workspaceId: string }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [contributions, setContributions] = useState<GoalContribution[]>([]);
  const [form, setForm] = useState(emptyGoal);

  const reload = async () => {
    const [nextGoals, nextContributions] = await Promise.all([
      api.goals(workspaceId),
      api.goalContributions(workspaceId)
    ]);
    setGoals(nextGoals);
    setContributions(nextContributions);
  };

  useEffect(() => {
    reload();
  }, [workspaceId]);

  const euroGoals = useMemo(
    () => goals.filter((goal) => goal.currency === "EUR"),
    [goals]
  );

  async function saveGoal(event: FormEvent) {
    event.preventDefault();
    await api.createGoal({ ...form, workspaceId });
    setForm(emptyGoal);
    reload();
  }

  async function distribute() {
    const percentages = Object.fromEntries(
      euroGoals.map((goal, index) => [
        goal.id,
        index === 0 ? 60 : 40 / Math.max(1, euroGoals.length - 1)
      ])
    );
    await api.distributeGoals({
      workspaceId,
      month: "2026-06",
      currency: "EUR",
      totalAmount: 600,
      percentages
    });
    reload();
  }

  return (
    <div className="page-stack">
      <PageIntro
        eyebrow="Patrimonio"
        title="Ahorro, metas y progreso acumulado"
        description="Visión emocional del avance financiero del grupo con foco en objetivo, constancia y patrimonio líquido."
        actions={<div className="pill-static">{goals.length} metas</div>}
      >
        <div className="inline-meta-list">
          <span>{contributions.length} aportes registrados</span>
          <span>{euroGoals.length} metas en EUR</span>
        </div>
      </PageIntro>

      <SectionCard
        title="Progreso por meta"
        subtitle="Cards visuales y distribución mensual"
        actions={
          <button className="primary-button" onClick={distribute}>
            Distribuir ahorro de junio
          </button>
        }
      >
        <div className="goal-grid">
          {goals.map((goal) => {
            const progress = Math.min(
              100,
              Math.round((goal.currentAmount / goal.targetAmount) * 100)
            );
            return (
              <article key={goal.id} className="goal-card">
                <div className="goal-card-head">
                  <div>
                    <div className="goal-name">{goal.name}</div>
                    <div className="goal-desc">
                      {goal.currency} · {goal.description}
                    </div>
                  </div>
                  <div className="status-badge">{goal.liquidityType}</div>
                </div>
                <div className="goal-amount">
                  {goal.currentAmount.toLocaleString("es-ES")} /{" "}
                  {goal.targetAmount.toLocaleString("es-ES")}
                </div>
                <div className="progress-rail">
                  <div
                    className="progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="goal-foot">
                  <span>{progress}% completado</span>
                  <span>Objetivo mensual {goal.monthlyContributionTarget}</span>
                </div>
              </article>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="Historial de aportes"
        subtitle="Trazabilidad por meta y por fecha"
      >
        <div className="list-stack">
          {goals.map((goal) => {
            const goalContributions = contributions.filter(
              (item) => item.goalId === goal.id
            );
            return (
              <div key={goal.id} className="row-card history-card">
                <div>
                  <strong>{goal.name}</strong>
                  <div className="row-meta">
                    {goalContributions.length} aportes registrados
                  </div>
                </div>
                <div className="history-list">
                  {goalContributions.map((contribution) => (
                    <div key={contribution.id} className="history-item">
                      <span>{contribution.month}</span>
                      <span>{contribution.amount.toLocaleString("es-ES")}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="Nueva meta"
        subtitle="Alta operativa dentro de la app"
      >
        <form className="form-grid" onSubmit={saveGoal}>
          <input
            placeholder="Nombre"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <input
            type="number"
            placeholder="Objetivo"
            value={form.targetAmount}
            onChange={(event) =>
              setForm({ ...form, targetAmount: Number(event.target.value) })
            }
          />
          <input
            type="number"
            placeholder="Actual"
            value={form.currentAmount}
            onChange={(event) =>
              setForm({ ...form, currentAmount: Number(event.target.value) })
            }
          />
          <input
            type="number"
            placeholder="Aporte mensual"
            value={form.monthlyContributionTarget}
            onChange={(event) =>
              setForm({
                ...form,
                monthlyContributionTarget: Number(event.target.value)
              })
            }
          />
          <input
            placeholder="Descripción"
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
          />
          <button type="submit" className="primary-button">
            Guardar meta
          </button>
        </form>
      </SectionCard>
    </div>
  );
}
