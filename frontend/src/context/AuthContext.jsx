import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { setUnauthorizedHandler, tokenStore } from "../api/client.js";
import { authApi, usersApi } from "../api/services.js";
import { isTokenExpired, msUntilExpiry } from "../utils/jwt.js";
import { useToast } from "./ToastContext.jsx";
import { useI18n } from "./LanguageContext.jsx";

const AuthContext = createContext(null);
const MAX_TIMEOUT = 2 ** 31 - 1;

// status: "loading" (checking a saved token), "authenticated", "guest", or "offline" (server not reachable)
export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  const [token, setToken] = useState(() => tokenStore.get());
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (tokenStore.get() ? "loading" : "guest"));

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setToken(null);
    setUser(null);
    setStatus("guest");
  }, []);

  // After a page reload the saved token is checked by loading the profile (API-04).
  const restore = useCallback(async () => {
    const saved = tokenStore.get();
    if (!saved) return setStatus("guest");
    if (isTokenExpired(saved)) return clearSession();
    setStatus("loading");
    try {
      setUser(await usersApi.me());
      setStatus("authenticated");
    } catch (err) {
      if (err.status === 0) setStatus("offline");
      else clearSession();
    }
  }, [clearSession]);

  useEffect(() => {
    restore();
  }, [restore]);

  // A rejected or expired token anywhere in the app ends the session (unauthorized access handling).
  useEffect(() => {
    setUnauthorizedHandler((err) => {
      if (!tokenStore.get()) return;
      clearSession();
      toast.error(tRef.current(err.code === "ACCOUNT_DEACTIVATED" ? "auth.deactivated" : "auth.sessionExpired"));
      navigate("/login", { replace: true, state: { from: window.location.pathname + window.location.search } });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession, navigate, toast]);

  // Log out automatically when the JWT reaches its expiry time.
  useEffect(() => {
    if (!token) return undefined;
    const ms = msUntilExpiry(token);
    if (ms === null) return undefined;
    const id = setTimeout(() => {
      clearSession();
      toast.info(tRef.current("auth.sessionExpired"));
      navigate("/login", { replace: true });
    }, Math.min(Math.max(ms, 0), MAX_TIMEOUT));
    return () => clearTimeout(id);
  }, [token, clearSession, navigate, toast]);

  const login = useCallback(
    async (email, password) => {
      const result = await authApi.login({ email, password }); // API-02
      tokenStore.set(result.token);
      try {
        const me = await usersApi.me();
        setToken(result.token);
        setUser(me);
        setStatus("authenticated");
        return me;
      } catch (err) {
        clearSession();
        throw err;
      }
    },
    [clearSession],
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password }); // API-01
      return login(email, password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout(); // API-03
    } catch {
      /* the token is removed in any case */
    }
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback((changes) => setUser((current) => (current ? { ...current, ...changes } : current)), []);

  const value = useMemo(
    () => ({ user, status, isAdmin: user?.role === "admin", login, register, logout, updateUser, clearSession, retry: restore }),
    [user, status, login, register, logout, updateUser, clearSession, restore],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
