"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApiError, getMe, setUnauthorizedHandler } from "@/lib/api";
import { authClient, USE_MOCK_API, type AppSession } from "@/lib/auth";
import type { AuthUser, Customer } from "@/types/api";

export type AuthStatus = "loading" | "signed-out" | "needs-profile" | "ready" | "error";

interface AuthContextValue {
  status: AuthStatus;
  session: AppSession | null;
  user: AuthUser | null;
  customer: Customer | null;
  error: Error | null;
  /** Re-fetches GET /api/auth/me. */
  refreshMe: () => Promise<void>;
  /** Updates the cached customer after a profile create/update. */
  setCustomer: (customer: Customer) => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [session, setSession] = useState<AppSession | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [customer, setCustomerState] = useState<Customer | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const meLoadedFor = useRef<string | null>(null);

  const clear = useCallback(() => {
    meLoadedFor.current = null;
    setSession(null);
    setUser(null);
    setCustomerState(null);
    setStatus("signed-out");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authClient.signOut();
    } finally {
      clear();
    }
  }, [clear]);

  const loadMe = useCallback(async () => {
    setError(null);
    try {
      const me = await getMe();
      setSession({ email: me.user.email });
      setUser(me.user);
      setCustomerState(me.customer);
      setStatus(me.profileComplete && me.customer ? "ready" : "needs-profile");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOut();
        return;
      }
      setError(err instanceof Error ? err : new Error("Failed to load your account"));
      setStatus("error");
    }
  }, [signOut]);

  const handleSession = useCallback(
    (next: AppSession | null) => {
      if (!next) {
        clear();
        return;
      }
      setSession(next);
      // Token refreshes fire this too — only hit /me once per signed-in user.
      const key = next.email ?? "user";
      if (meLoadedFor.current !== key) {
        meLoadedFor.current = key;
        void loadMe();
      }
    },
    [clear, loadMe],
  );

  useEffect(() => {
    let active = true;
    setUnauthorizedHandler(() => {
      if (active) void signOut();
    });

    if (USE_MOCK_API) {
      authClient
        .getSession()
        .then((s) => active && handleSession(s))
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err : new Error(String(err)));
          setStatus("error");
        });
      const unsubscribe = authClient.onChange((s) => active && handleSession(s));
      return () => {
        active = false;
        unsubscribe();
        setUnauthorizedHandler(null);
      };
    }

    void loadMe();
    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, [handleSession, loadMe, signOut]);

  const refreshMe = useCallback(async () => {
    setStatus("loading");
    await loadMe();
  }, [loadMe]);

  const setCustomer = useCallback((c: Customer) => {
    setCustomerState(c);
    setStatus("ready");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      user,
      customer,
      error,
      refreshMe,
      setCustomer,
      signInWithGoogle: () => authClient.signInWithGoogle(),
      signOut,
    }),
    [status, session, user, customer, error, refreshMe, setCustomer, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
