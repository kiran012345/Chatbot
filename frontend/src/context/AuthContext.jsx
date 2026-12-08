import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  getInMemoryAccessToken,
  setInMemoryAccessToken,
} from "../services/api";
import {
  fetchAuthMe,
  loginUser,
  logoutUser,
  refreshAuthSession,
  registerUser,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const bootstrapSession = useCallback(async () => {
    setLoading(true);
    try {
      const data = await refreshAuthSession();
      if (data?.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setInMemoryAccessToken("");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setInMemoryAccessToken("");
    };
    window.addEventListener("coop-auth-expired", handleExpired);
    return () => window.removeEventListener("coop-auth-expired", handleExpired);
  }, []);

  const login = useCallback(async ({ email, password, remember_me = false }) => {
    const data = await loginUser({ email, password, remember_me });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const fresh = await fetchAuthMe();
    setUser(fresh);
    return fresh;
  }, []);

  const role = user?.role || "";
  const isAuthenticated = Boolean(user);
  const isAdmin = role === "admin" || role === "super_admin";
  const isSuperAdmin = role === "super_admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        isAuthenticated,
        isAdmin,
        isSuperAdmin,
        accessToken: getInMemoryAccessToken(),
        login,
        register,
        logout,
        refreshProfile,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
