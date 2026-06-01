import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { homeForRole } from "../nav.js";
import { validateEmail, validatePassword } from "../formRules.js";

/** Decoración de fondo (solo visual). */
function LoginBackdrop() {
  return (
    <div className="login-backdrop" aria-hidden="true">
      <div className="login-bg-gradient" />
      <div className="login-grid-overlay" />
      <div className="login-glow login-glow--a" />
      <div className="login-glow login-glow--b" />
      <div className="login-particles" />

      <svg className="login-drone login-drone--1" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="loginDroneFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <ellipse cx="48" cy="52" rx="22" ry="11" fill="url(#loginDroneFill)" opacity="0.92" />
        <path d="M48 52 L22 22 M48 52 L74 22 M48 52 L22 82 M48 52 L74 82" stroke="#60a5fa" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="22" cy="22" r="13" stroke="#bae6fd" strokeWidth="2.5" fill="rgba(15,23,42,0.35)" opacity="0.85" />
        <circle cx="74" cy="22" r="13" stroke="#bae6fd" strokeWidth="2.5" fill="rgba(15,23,42,0.35)" opacity="0.85" />
        <circle cx="22" cy="82" r="13" stroke="#bae6fd" strokeWidth="2.5" fill="rgba(15,23,42,0.35)" opacity="0.85" />
        <circle cx="74" cy="82" r="13" stroke="#bae6fd" strokeWidth="2.5" fill="rgba(15,23,42,0.35)" opacity="0.85" />
      </svg>

      <svg className="login-drone login-drone--2" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="loginDroneFill2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>
        <ellipse cx="48" cy="52" rx="22" ry="11" fill="url(#loginDroneFill2)" opacity="0.75" />
        <path d="M48 52 L22 22 M48 52 L74 22 M48 52 L22 82 M48 52 L74 82" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="22" cy="22" r="13" stroke="#7dd3fc" strokeWidth="2.5" fill="rgba(15,23,42,0.25)" opacity="0.75" />
        <circle cx="74" cy="22" r="13" stroke="#7dd3fc" strokeWidth="2.5" fill="rgba(15,23,42,0.25)" opacity="0.75" />
        <circle cx="22" cy="82" r="13" stroke="#7dd3fc" strokeWidth="2.5" fill="rgba(15,23,42,0.25)" opacity="0.75" />
        <circle cx="74" cy="82" r="13" stroke="#7dd3fc" strokeWidth="2.5" fill="rgba(15,23,42,0.25)" opacity="0.75" />
      </svg>

      <svg className="login-drone login-drone--3" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="48" cy="52" rx="18" ry="9" fill="#38bdf8" opacity="0.45" />
        <path d="M48 52 L26 28 M48 52 L70 28 M48 52 L26 76 M48 52 L70 76" stroke="#94a3b8" strokeWidth="2.8" strokeLinecap="round" opacity="0.8" />
        <circle cx="26" cy="28" r="11" stroke="#64748b" strokeWidth="2" fill="rgba(15,23,42,0.4)" opacity="0.65" />
        <circle cx="70" cy="28" r="11" stroke="#64748b" strokeWidth="2" fill="rgba(15,23,42,0.4)" opacity="0.65" />
        <circle cx="26" cy="76" r="11" stroke="#64748b" strokeWidth="2" fill="rgba(15,23,42,0.4)" opacity="0.65" />
        <circle cx="70" cy="76" r="11" stroke="#64748b" strokeWidth="2" fill="rgba(15,23,42,0.4)" opacity="0.65" />
      </svg>

      <div className="login-scan-sweep" />
    </div>
  );
}

export function Login() {
  const { user, ready, login } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState(null);
  const [ok, setOk] = useState(null);
  const nav = useNavigate();

  if (!ready) {
    return (
      <div className="login-shell">
        <LoginBackdrop />
        <main className="login-main">
          <section className="panel panel--auth login-card login-card--idle">
            <p className="hint login-loading-text">Cargando…</p>
          </section>
        </main>
      </div>
    );
  }
  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    const eErr = validateEmail(email);
    if (eErr) {
      setErr(eErr);
      return;
    }
    const pErr = validatePassword(password);
    if (pErr) {
      setErr(pErr);
      return;
    }
    try {
      const u = await login(email, password);
      nav(homeForRole(u.role), { replace: true });
    } catch (er) {
      setErr(er.message);
    }
  }

  async function onRegister(e) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    const eErr = validateEmail(email);
    if (eErr) return setErr(eErr);
    const pErr = validatePassword(password);
    if (pErr) return setErr(pErr);
    if (!String(name ?? "").trim()) return setErr("Nombre requerido");
    if (!role) return setErr("Selecciona un rol");
    try {
      await api.register({ name, email, password, role });
      setOk("Cuenta creada. Ahora inicia sesión.");
      setMode("login");
      setPassword("");
    } catch (er) {
      setErr(er.message);
    }
  }

  const passwordAuto = mode === "login" ? "current-password" : "new-password";

  return (
    <div className="login-shell">
      <LoginBackdrop />
      <main className="login-main">
        <section className="panel panel--auth login-card">
          <p className="login-brand-tag">Campus ITL · logística aérea</p>
          <h2>Ingreso — Aero-Laguna Drones</h2>
          <div className="auth-mode-switch" role="tablist" aria-label="Tipo de acceso">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`btn ${mode === "login" ? "" : "secondary"} small auth-mode-btn`}
              onClick={() => {
                setMode("login");
                setErr(null);
                setOk(null);
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`btn ${mode === "register" ? "" : "secondary"} small auth-mode-btn`}
              onClick={() => {
                setMode("register");
                setErr(null);
                setOk(null);
              }}
            >
              Crear cuenta
            </button>
          </div>
          <p className="hint">Usa tu correo institucional y contraseña.</p>
          <form className="form-grid" onSubmit={mode === "login" ? onSubmit : onRegister}>
            {mode === "register" && (
              <>
                <label>
                  Nombre
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
                </label>
                <label>
                  Rol
                  <select value={role} onChange={(e) => setRole(e.target.value)} required>
                    <option value="" disabled>
                      Selecciona rol
                    </option>
                    <option value="usuario">usuario</option>
                    <option value="estudiante">estudiante</option>
                    <option value="docente">docente</option>
                    <option value="direccion">direccion</option>
                    <option value="sistemas">sistemas</option>
                    <option value="operador">operador</option>
                    <option value="administrador">administrador</option>
                  </select>
                </label>
              </>
            )}
            <label>
              Correo
              <input
                type="email"
                inputMode="email"
                required
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
              />
            </label>
            <label>
              Contraseña
              <span className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={passwordAuto}
                />
                <button
                  type="button"
                  className="btn secondary password-toggle"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? "Ocultar" : "Ver"}
                </button>
              </span>
            </label>
            <button className="btn auth-submit" type="submit">
              {mode === "login" ? "Entrar" : "Registrar"}
            </button>
          </form>
          {err && <p className="error">{err}</p>}
          {ok && <p className="success-msg">{ok}</p>}
        </section>
      </main>
    </div>
  );
}
