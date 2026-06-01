import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(async () => {
    try {
      const t = localStorage.getItem("token");
      if (t) await api.logout();
    } catch {
      /* si la API no responde igual cerramos sesión local */
    } finally {
      localStorage.removeItem("token");
      setUser(null);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password);
    localStorage.setItem("token", data.token);
    setUser(data.user);
    return data.user;
  }, []);

  useEffect(() => {
    const t = localStorage.getItem("token");
    if (!t) {
      setReady(true);
      return;
    }
    api
      .me()
      .then((u) => setUser({ id: String(u.id ?? u._id), email: u.email, name: u.name, role: u.role }))
      .catch(() => {
        localStorage.removeItem("token");
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, logout, isRole: (roles) => user && roles.includes(user.role) }),
    [user, ready, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth fuera de AuthProvider");
  return ctx;
}
