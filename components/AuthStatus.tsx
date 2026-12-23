"use client";

import { signOut } from "firebase/auth";
import { useAuth } from "./AuthProvider";

export default function AuthStatus() {
  const { user, auth } = useAuth();
  if (!user || !auth) return null;

  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <span className="hidden max-w-48 truncate text-muted sm:inline">{user.email}</span>
      <button onClick={() => void signOut(auth)} className="min-h-11 rounded-xl border border-line px-3 py-2 text-sm">Keluar</button>
    </div>
  );
}
