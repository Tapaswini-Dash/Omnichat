import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { loginRequest, signupRequest, getMe, logoutRequest, logoutAllRequest } from "../utils/api";

const AuthContext = createContext(null);

const formatApiError = (detail, fallback) => {
  if (Array.isArray(detail)) {
    return detail
      .map((item) => item?.msg || item?.message)
      .filter(Boolean)
      .join(", ") || fallback;
  }

  if (typeof detail === "string") {
    return detail;
  }

  return fallback;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const didRestoreSession = useRef(false);

// ── Restore session on mount ──────────────────────────────────────────────
  // No localStorage — we just call /auth/me and let the cookie do the work
  useEffect(() => {
    if (didRestoreSession.current) return;
    didRestoreSession.current = true;

    const restore = async () => {
      try {
        const res = await getMe();
        setUser(res.data.user || res.data);
      } catch {
        // Cookie expired or not set — user is logged out
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  // ── Proactive session refresh every 5min ──────────────────────────────────
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(async () => {
      try {
        const res = await getMe();
        setUser(res.data.user || res.data);
      } catch {
        console.warn("Session refresh failed, logging out");
        setUser(null);
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [user]);

  // ── Login ─────────────────────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    try {
      const res = await loginRequest(email, password);
      // Cookies are set by browser automatically (HttpOnly)
      // We just store user info in state (NOT token)
      setUser(res.data.user);
      return { success: true, user: res.data.user };
    } catch (err) {
      const detail = err.response?.data?.detail;
      // Handle rate limit error
      if (err.response?.status === 429) {
        return { success: false, error: formatApiError(detail, "Too many attempts. Please wait.") };
      }
      return { success: false, error: formatApiError(detail, "Invalid email or password") };
    }
  }, []);

  // ── Signup ────────────────────────────────────────────────────────────────
  const signup = useCallback(async (data) => {
    try {
      const res = await signupRequest(data);
      setUser(res.data.user);
      return { success: true, user: res.data.user };
    } catch (err) {
      const message = formatApiError(err.response?.data?.detail, "Signup failed");
      return { success: false, error: message };
    }
  }, []);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {}
    setUser(null);
    // Force full reload so GSI re-initializes fresh and doesn't
    // auto-select the previous Google account
    window.location.href = "/auth";
  }, []);

  // ── Logout all devices ────────────────────────────────────────────────────
  const logoutAll = useCallback(async () => {
    try {
      await logoutAllRequest();
    } catch {}
    setUser(null);
    window.location.href = "/auth";
  }, []);

  // ── Update user state (after profile edit) ────────────────────────────────
  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const isAuthenticated = !!user && !loading;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        signup,
        logout,
        logoutAll,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};

export default AuthContext;
