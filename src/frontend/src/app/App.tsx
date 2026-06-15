import { NavLink, Route, Routes } from "react-router-dom";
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

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
);

const navigation = [
  { to: "/", label: "Dashboard" },
  { to: "/movimientos", label: "Movimientos" },
  { to: "/metas", label: "Metas" },
  { to: "/presupuestos", label: "Presupuestos" },
  { to: "/reportes", label: "Reportes" },
  { to: "/configuracion", label: "Configuración" }
];

export function App() {
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string>("");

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

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-title">Family Finance</div>
          <div className="brand-subtitle">Control financiero multi-grupo</div>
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
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <div>
            <h1>Finanzas 2026</h1>
            <p>
              Estética y densidad inspiradas en los dashboards base, elevadas a
              una app SaaS.
            </p>
          </div>
          <div className="topbar-user">
            <div className="user-chip">{session.user.fullName}</div>
          </div>
        </header>
        <Routes>
          <Route
            path="/"
            element={<DashboardPage workspaceId={workspaceId} />}
          />
          <Route
            path="/movimientos"
            element={<TransactionsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/metas"
            element={<GoalsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/presupuestos"
            element={<BudgetsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/reportes"
            element={<ReportsPage workspaceId={workspaceId} />}
          />
          <Route
            path="/configuracion"
            element={
              <SettingsPage
                workspaceId={workspaceId}
                onWorkspaceChange={setWorkspaceId}
                onSessionRefresh={refreshSession}
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}
