import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import {
  IconBook,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconDrone,
  IconGraduationCap,
  IconHome,
  IconLogOut,
  IconMapPin,
  IconMonitor,
  IconPlus,
  IconSettings,
} from "./icons/Icons.jsx";

const STORAGE_KEY = "aero-sidebar-collapsed";

function NavIcon({ children }) {
  return <span className="sidebar-nav__icon">{children}</span>;
}

const icons = {
  inicio: (
    <NavIcon>
      <IconHome size={20} />
    </NavIcon>
  ),
  direccion: (
    <NavIcon>
      <IconPlus size={20} />
    </NavIcon>
  ),
  estudiante: (
    <NavIcon>
      <IconGraduationCap size={20} />
    </NavIcon>
  ),
  docente: (
    <NavIcon>
      <IconBook size={20} />
    </NavIcon>
  ),
  admin: (
    <NavIcon>
      <IconSettings size={20} />
    </NavIcon>
  ),
  operador: (
    <NavIcon>
      <IconDrone size={20} />
    </NavIcon>
  ),
  historial: (
    <NavIcon>
      <IconClock size={20} />
    </NavIcon>
  ),
  monitoreo: (
    <NavIcon>
      <IconMapPin size={20} />
    </NavIcon>
  ),
  sistemas: (
    <NavIcon>
      <IconMonitor size={20} />
    </NavIcon>
  ),
  salir: (
    <NavIcon>
      <IconLogOut size={20} />
    </NavIcon>
  ),
};

function NavItem({ to, end, icon, label, collapsed, onNavigate }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `sidebar-nav__link${isActive ? " active" : ""}`}
      title={collapsed ? label : undefined}
      onClick={onNavigate}
    >
      {icon}
      <span className="sidebar-nav__label">{label}</span>
    </NavLink>
  );
}

export function useSidebarState() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return {
    collapsed,
    mobileOpen,
    setMobileOpen,
    toggleCollapse: () => setCollapsed((c) => !c),
  };
}

export function AppSidebar({ mobileOpen, onMobileClose, onToggleCollapse, collapsed }) {
  const { user, logout } = useAuth();

  const closeMobile = () => onMobileClose?.();

  const navItems = [];

  if (user.role === "estudiante" || user.role === "docente" || user.role === "usuario" || user.role === "direccion") {
    navItems.push({ to: "/inicio", end: true, icon: icons.inicio, label: "Inicio" });
  }
  if (user.role === "estudiante") {
    navItems.push({ to: "/estudiante", icon: icons.estudiante, label: "Solicitar envío" });
  }
  if (user.role === "docente") {
    navItems.push({ to: "/docente", icon: icons.docente, label: "Solicitar envío" });
  }
  if (user.role === "direccion") {
    navItems.push({ to: "/", icon: icons.direccion, label: "Solicitar envío" });
  }
  if (user.role === "administrador") {
    navItems.push({ to: "/admin", end: true, icon: icons.admin, label: "Admin" });
  }
  if (user.role === "operador" || user.role === "sistemas" || user.role === "administrador") {
    navItems.push({ to: "/operador", end: true, icon: icons.operador, label: "Operador" });
    navItems.push({ to: "/operador/historial", icon: icons.historial, label: "Historial op." });
  }
  if (user.role === "sistemas" || user.role === "administrador") {
    navItems.push({ to: "/sistemas", icon: icons.sistemas, label: "Sistemas" });
  }
  if (user.role === "estudiante" || user.role === "docente" || user.role === "usuario" || user.role === "direccion") {
    navItems.push({ to: "/historial", icon: icons.historial, label: "Historial" });
  }
  if (user.role !== "operador") {
    navItems.push({ to: "/monitoreo", icon: icons.monitoreo, label: "Monitoreo" });
  }

  return (
    <>
      <div
        className={`sidebar-backdrop${mobileOpen ? " is-open" : ""}`}
        aria-hidden={!mobileOpen}
        onClick={closeMobile}
      />
      <aside
        className={`app-sidebar${collapsed ? " app-sidebar--collapsed" : ""}${mobileOpen ? " app-sidebar--mobile-open" : ""}`}
        aria-label="Menú principal"
      >
        <div className="app-sidebar__head">
          <div className="app-sidebar__brand">
            <strong className="app-sidebar__title">Aero-Laguna</strong>
            <span className="app-sidebar__subtitle">Drones ITL</span>
          </div>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expandir menú" : "Ocultar menú"}
            title={collapsed ? "Expandir" : "Ocultar"}
          >
            {collapsed ? <IconChevronRight size={20} /> : <IconChevronLeft size={20} />}
          </button>
        </div>

        <div className="app-sidebar__user">
          <span className="app-sidebar__user-name">{user.name}</span>
          <span className="app-sidebar__user-role">{user.role}</span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavItem
              key={item.to}
              to={item.to}
              end={item.end}
              icon={item.icon}
              label={item.label}
              collapsed={collapsed}
              onNavigate={closeMobile}
            />
          ))}
        </nav>

        <div className="app-sidebar__foot">
          <button
            type="button"
            className="sidebar-nav__link sidebar-nav__link--button"
            title={collapsed ? "Salir" : undefined}
            onClick={() => logout()}
          >
            {icons.salir}
            <span className="sidebar-nav__label">Salir</span>
          </button>
        </div>
      </aside>
    </>
  );
}
