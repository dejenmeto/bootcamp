import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { setAccessToken, setRefreshHandler } from "../services/api.js";
import { authService } from "../services/auth.service.js";

const AuthContext = createContext(null);
const REFRESH_KEY = "ebms.refreshToken";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((s) => {
    setAccessToken(s.accessToken);
    localStorage.setItem(REFRESH_KEY, s.refreshToken);
    setUser(s.user);
    setRoles(s.roles ?? []);
    setPermissions(s.permissions ?? []);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    localStorage.removeItem(REFRESH_KEY);
    setUser(null);
    setRoles([]);
    setPermissions([]);
  }, []);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem(REFRESH_KEY);
    if (!token) return false;
    try {
      const session = await authService.refresh(token);
      applySession(session);
      return true;
    } catch {
      clearSession();
      return false;
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    setRefreshHandler(refresh);
  }, [refresh]);

  // BOOT: try to restore session once. Always resolves loading.
  useEffect(() => {
    let alive = true;

    (async () => {
      const token = localStorage.getItem(REFRESH_KEY);
      if (token) {
        try {
          const session = await authService.refresh(token);
          if (alive) applySession(session);
        } catch {
          if (alive) clearSession();
        }
      }
      if (alive) setLoading(false);
    })();

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email, password) => {
      const session = await authService.login(email, password);
      applySession(session);
      // Give React one tick to commit state before caller navigates
      await new Promise((r) => setTimeout(r, 0));
      return session;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    const token = localStorage.getItem(REFRESH_KEY);
    try {
      if (token) await authService.logout(token);
    } catch {
      /* ignore */
    }
    clearSession();
  }, [clearSession]);

  const hasRole = useCallback((r) => roles.includes(r), [roles]);
  const hasPermission = useCallback(
    (p) => permissions.includes(p),
    [permissions],
  );

  const value = useMemo(
    () => ({
      user,
      roles,
      permissions,
      loading,
      isAuthenticated: !!user,
      login,
      logout,
      hasRole,
      hasPermission,
    }),
    [user, roles, permissions, loading, login, logout, hasRole, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
