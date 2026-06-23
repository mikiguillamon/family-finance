import {
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation
} from "react-router-dom";
import { useEffect, useState } from "react";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
} from "chart.js";
import { SessionPayload } from "@family-finance/domain";
import { api } from "./api";
import { DashboardPage } from "../pages/DashboardPage";
import { TransactionsPage } from "../pages/TransactionsPage";
import { GoalsPage } from "../pages/GoalsPage";
import { BudgetsPage } from "../pages/BudgetsPage";
import { ReportsPage } from "../pages/ReportsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { TreasuryPage } from "../pages/TreasuryPage";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
);

const navigation = [
  {
    to: "/",
    label: "Inicio",
    eyebrow: "Resumen ejecutivo",
    title: "Inicio financiero",
    description:
      "Lectura rápida del momento actual del grupo: liquidez, flujo y foco de ahorro."
  },
  {
    to: "/tesoreria",
    label: "Tesorería",
    eyebrow: "Caja y cuentas",
    title: "Tesorería del grupo",
    description:
      "Vista operativa para revisar cuentas, saldos visibles y próximos movimientos."
  },
  {
    to: "/movimientos",
    label: "Movimientos",
    eyebrow: "Libro diario",
    title: "Operativa de movimientos",
    description:
      "Entrada, revisión e importación del histórico de ingresos, gastos y transferencias."
  },
  {
    to: "/planificacion",
    label: "Planificación",
    eyebrow: "Plan vs realidad",
    title: "Planificación del mes",
    description:
      "Presupuesto y control de desvíos para traducir el gasto en decisiones."
  },
  {
    to: "/patrimonio",
    label: "Patrimonio",
    eyebrow: "Ahorro y metas",
    title: "Patrimonio y progreso",
    description:
      "Lectura de ahorro acumulado, metas activas y ritmo de avance financiero."
  },
  {
    to: "/ajustes",
    label: "Ajustes",
    eyebrow: "Administración",
    title: "Ajustes del workspace",
    description:
      "Catálogos, workspaces, proveedor de datos y mantenimiento del sistema."
  }
];

function AppShell() {
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string>("");
  const location = useLocation();

  const refreshSession = () =>
    api.session().then((payload) => {
      setSession(payload);
      setWorkspaceId((current) =>
        current &&
        payload.workspaces.some((workspace) => workspace.id === current)
          ? current
          : payload.activeWorkspaceId
      );
    });

  useEffect(() => {
    refreshSession();
  }, []);

  if (!session || !workspaceId) {
    return <div className="app-loading">Cargando espacio financiero...</div>;
  }

  const currentNav =
    navigation.find((item) =>
      item.to === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(item.to)
    ) || navigation[0];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-panel">
          <div className="brand-block">
            <div className="brand-title">Family Finance</div>
            <div className="brand-subtitle">
              Tesorería, planificación y patrimonio familiar
            </div>
          </div>
          <div className="sidebar-spotlight">
            <div className="sidebar-spotlight-label">Foco actual</div>
            <div className="sidebar-spotlight-value">{currentNav.label}</div>
            <div className="sidebar-spotlight-copy">
              Navegación reorganizada por decisiones financieras reales.
            </div>
          </div>
        </div>
        <label className="field-stack">
          <span>Grupo activo</span>
          <select
            value={workspaceId}
            onChange={(event) => setWorkspaceId(event.target.value)}
          >
            {session.workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
        </label>
        <nav className="sidebar-nav">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `nav-link${isActive ? " active" : ""}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="row-meta">Acceso legado</div>
          <div className="legacy-link-stack">
            <NavLink to="/reportes" className="ghost-link">
              Analítica detallada
            </NavLink>
          </div>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar shell-topbar">
          <div className="topbar-copy">
            <div className="topbar-eyebrow">{currentNav.eyebrow}</div>
            <h1>{currentNav.title}</h1>
            <p>{currentNav.description}</p>
          </div>
          <div className="topbar-actions">
            <div className="pill-static">
              {session.workspaces.length} grupos
            </div>
            <div className="pill-static">Workspace activo</div>
            <div className="user-chip">{session.user.fullName}</div>
          </div>
        </header>
        <Routes>
          <Route
            path="/"
            element={<DashboardPage workspaceId={workspaceId} />}
          />
          <Route
            path="/tesoreria"
            element={<TreasuryPage workspaceId={workspaceId} />}
          />
          <Route
            path="/movimientos"
            element={<TransactionsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/patrimonio"
            element={<GoalsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/planificacion"
            element={<BudgetsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/reportes"
            element={<ReportsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/ajustes"
            element={
              <SettingsPage
                workspaceId={workspaceId}
                onWorkspaceChange={setWorkspaceId}
                onSessionRefresh={refreshSession}
              />
            }
          />
          <Route
            path="/metas"
            element={<Navigate to="/patrimonio" replace />}
          />
          <Route
            path="/presupuestos"
            element={<Navigate to="/planificacion" replace />}
          />
          <Route
            path="/configuracion"
            element={<Navigate to="/ajustes" replace />}
          />
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return <AppShell />;
}
