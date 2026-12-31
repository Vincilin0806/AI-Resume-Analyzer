"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  type AuthUser,
} from "@/lib/auth-service";
import { ApiError } from "@/lib/api-client";

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  authError: string | null;
  refreshUser: () => Promise<AuthUser>;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setAuthError(null);
      return currentUser;
    } catch (error) {
      setUser(null);
      if (!(error instanceof ApiError && error.status === 401)) {
        setAuthError(error instanceof Error ? error.message : "Could not verify your session.");
      } else {
        setAuthError(null);
      }
      throw error;
    }
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const currentUser = await loginUser(email, password);
    setUser(currentUser);
    setAuthError(null);
    return currentUser;
  }, []);

  const signOut = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setAuthError(null);
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
          setAuthError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setUser(null);
        if (cause instanceof ApiError && cause.status === 401) {
          setAuthError(null);
        } else {
          setAuthError(
            cause instanceof Error
              ? `Could not verify your session: ${cause.message}`
              : "Could not verify your session. Check the backend connection and try again.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({ user, loading, authError, refreshUser, signIn, signOut }),
    [user, loading, authError, refreshUser, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
