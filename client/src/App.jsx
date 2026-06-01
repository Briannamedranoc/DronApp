import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import "./App.css";
import "./components/icons/icons.css";
import { IconMenu } from "./components/icons/Icons.jsx";
import { AppSidebar, useSidebarState } from "./components/AppSidebar.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { homeForRole } from "./nav.js";
import { Login } from "./pages/Login.jsx";
import { Estudiante } from "./pages/Estudiante.jsx";
import { Docente } from "./pages/Docente.jsx";
import { Admin } from "./pages/Admin.jsx";
import { OperadorQueue } from "./pages/OperadorQueue.jsx";
import { OperadorHistorial } from "./pages/OperadorHistorial.jsx";
import { DireccionForm } from "./components/DireccionForm.jsx";
import { SistemasModule } from "./components/SistemasModule.jsx";
import { Monitoring } from "./components/Monitoring.jsx";
import { UsuarioHistorial } from "./pages/UsuarioHistorial.jsx";
import { UserDashboard } from "./pages/UserDashboard.jsx";

function ProtectedRoute({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) {
    return (
      <main className="page">
        <p className="hint">Cargando…</p>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }
  return children;
}

function OperadorOutlet() {
  return (
    <ProtectedRoute roles={["operador", "sistemas", "administrador"]}>
      <Outlet />
    </ProtectedRoute>
  );
}

function Layout() {
  const { user } = useAuth();
  const { collapsed, mobileOpen, setMobileOpen, toggleCollapse } = useSidebarState();

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className={`app-layout${collapsed ? " app-layout--sidebar-collapsed" : ""}`}>
      <AppSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onToggleCollapse={toggleCollapse}
      />
      <div className="app-main">
        <header className="app-main__bar">
          <button
            type="button"
            className="btn secondary small app-menu-btn"
            aria-label="Abrir menú"
            onClick={() => setMobileOpen(true)}
          >
            <IconMenu size={20} />
          </button>
          <span className="app-main__bar-title">Aero-Laguna Drones</span>
        </header>
        <Outlet />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route
            path="/"
            element={
              <ProtectedRoute roles={["direccion"]}>
                <DireccionForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sistemas"
            element={
              <ProtectedRoute roles={["sistemas", "administrador"]}>
                <SistemasModule />
              </ProtectedRoute>
            }
          />
          <Route
            path="/inicio"
            element={
              <ProtectedRoute roles={["estudiante", "docente", "usuario", "direccion"]}>
                <UserDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/monitoreo"
            element={
              <ProtectedRoute roles={["direccion", "sistemas", "administrador", "estudiante", "docente", "usuario"]}>
                <Monitoring />
              </ProtectedRoute>
            }
          />
          <Route path="/mapa-rutas" element={<Navigate to="/monitoreo" replace />} />
          <Route
            path="/historial"
            element={
              <ProtectedRoute roles={["estudiante", "docente", "usuario", "direccion"]}>
                <UsuarioHistorial />
              </ProtectedRoute>
            }
          />
          <Route
            path="/estudiante"
            element={
              <ProtectedRoute roles={["estudiante"]}>
                <Estudiante />
              </ProtectedRoute>
            }
          />
          <Route
            path="/docente"
            element={
              <ProtectedRoute roles={["docente"]}>
                <Docente />
              </ProtectedRoute>
            }
          />
          <Route path="/operador" element={<OperadorOutlet />}>
            <Route index element={<OperadorQueue />} />
            <Route path="historial" element={<OperadorHistorial />} />
          </Route>
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["administrador"]}>
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route path="/seguimiento" element={<Navigate to="/monitoreo" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Route>
      </Routes>
    </div>
  );
}
