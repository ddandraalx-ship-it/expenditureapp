"use client";

import { onAuthStateChanged, setPersistence, browserLocalPersistence, type Auth, type User } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { createContext, useContext, useEffect, useState } from "react";
import { firebaseConfigured } from "@/lib/firebase-client";

type AuthState = {
  user: User | null;
  auth: Auth | null;
  db: Firestore | null;
  loading: boolean;
  error: string | null;
};

const AuthContext = createContext<AuthState>({
  user: null,
  auth: null,
  db: null,
  loading: true,
  error: null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    auth: null,
    db: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!firebaseConfigured) {
      setState({ user: null, auth: null, db: null, loading: false, error: null });
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    void import("@/lib/firebase-client")
      .then(async ({ getFirebaseClient }) => {
        const { auth, db } = getFirebaseClient();
        await setPersistence(auth, browserLocalPersistence);
        if (!active) return;
        setState((current) => ({ ...current, auth, db }));
        unsubscribe = onAuthStateChanged(
          auth,
          (user) => setState((current) => ({ ...current, user, loading: false, error: null })),
          (error) => setState((current) => ({ ...current, loading: false, error: error.message })),
        );
      })
      .catch((error: unknown) => {
        if (active) setState((current) => ({
          ...current,
          loading: false,
          error: error instanceof Error ? error.message : "Firebase gagal diinisialisasi.",
        }));
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
