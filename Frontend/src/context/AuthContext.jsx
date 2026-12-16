import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  authApi,
  clearTokens,
  readTokens,
  writeTokens,
} from "../lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    const tokens = readTokens();

    const bootstrap = async () => {
      if (!tokens?.access && !tokens?.refresh) {
        if (active) setInitializing(false);
        return;
      }
      try {
        const data = await authApi.me();
        if (active) setUser(data);
      } catch {
        clearTokens();
        if (active) setUser(null);
      } finally {
        if (active) setInitializing(false);
      }
    };

    bootstrap();

    const handleExpired = () => setUser(null);
    window.addEventListener("utd-auth-expired", handleExpired);
    return () => {
      active = false;
      window.removeEventListener("utd-auth-expired", handleExpired);
    };
  }, []);

  const login = useCallback(async (email, password, remember = true) => {
    const data = await authApi.login({ email, password });
    writeTokens(
      { access: data.access, refresh: data.refresh },
      remember,
    );
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async ({
      firstName,
      lastName,
      email,
      password,
      passwordConfirm,
    }) => {
      const data = await authApi.register({
        first_name: firstName,
        last_name: lastName,
        email,
        password,
        password_confirm: passwordConfirm,
      });
      writeTokens({ access: data.access, refresh: data.refresh }, true);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    const tokens = readTokens();
    try {
      if (tokens?.refresh) await authApi.logout(tokens.refresh);
    } catch {
      // Signing out locally must succeed even if the server call fails.
    }
    clearTokens();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({ user, initializing, login, register, logout, refreshUser }),
    [user, initializing, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
};
