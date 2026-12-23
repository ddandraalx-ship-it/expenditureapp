"use client";

import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { useAuth } from "./AuthProvider";
import WalletOpeningAnimation from "./WalletOpeningAnimation";

let walletOpeningPlayed = false;

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading, error, auth } = useAuth();

  if (loading) return <main className="py-16 text-center text-muted">Memuat akun…</main>;
  if (error) return <main className="surface my-10 p-6" role="alert">Gagal menghubungkan Firebase: {error}</main>;
  if (!auth) return <AuthScreen configured={false} />;
  if (!user) return <AuthScreen configured />;
  return <AuthenticatedContent>{children}</AuthenticatedContent>;
}

function AuthenticatedContent({ children }: { children: React.ReactNode }) {
  const [openingWallet, setOpeningWallet] = useState(false);

  useEffect(() => {
    if (walletOpeningPlayed) return;
    walletOpeningPlayed = true;
    setOpeningWallet(true);
  }, []);

  return (
    <>
      {children}
      {openingWallet && <WalletOpeningAnimation onComplete={() => setOpeningWallet(false)} />}
    </>
  );
}

function AuthScreen({ configured }: { configured: boolean }) {
  const { auth } = useAuth();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth || busy) return;
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    try {
      if (register) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
    } catch (cause) {
      setError(authMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function signInGoogle() {
    if (!auth || busy) return;
    setBusy(true);
    setError("");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (cause) {
      setError(authMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  if (!configured) {
    return (
      <main className="mx-auto max-w-lg py-10">
        <section className="surface p-6 sm:p-8">
          <h1 className="text-2xl font-semibold">Hubungkan akun Firebase</h1>
          <p className="mt-3 text-muted">Konfigurasi Firebase belum tersedia di aplikasi ini.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg py-10">
      <section className="surface p-6 sm:p-8">
        <p className="text-sm font-medium text-muted">Catatan Uang · sinkron lintas perangkat</p>
        <h1 className="mt-2 text-3xl font-semibold">{register ? "Buat akun" : "Masuk ke akunmu"}</h1>
        <p className="mt-2 text-sm text-muted">Masuk pertama kali perlu koneksi internet. Data yang pernah dibuka akan tersedia offline dan tersinkron saat online lagi.</p>

        <button type="button" onClick={signInGoogle} disabled={busy} className="mt-6 min-h-11 w-full rounded-xl border border-line px-4 py-3 font-semibold disabled:opacity-50">
          Lanjutkan dengan Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-line" />
          atau email dan password
          <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input className="field" type="email" name="email" required autoComplete="email" placeholder="Email" aria-label="Email" />
          <input className="field" type="password" name="password" required minLength={6} autoComplete={register ? "new-password" : "current-password"} placeholder="Password (minimal 6 karakter)" aria-label="Password" />
          <button className="btn w-full disabled:opacity-50" disabled={busy}>{register ? "Daftar dengan email" : "Masuk dengan email"}</button>
        </form>

        {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
        <button type="button" onClick={() => { setRegister((value) => !value); setError(""); }} className="mt-5 min-h-11 text-sm underline">
          {register ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
        </button>
      </section>
    </main>
  );
}

function authMessage(cause: unknown) {
  if (!(cause instanceof Error)) return "Autentikasi gagal. Periksa koneksi dan coba lagi.";
  if ("code" in cause && cause.code === "auth/unauthorized-domain") {
    return "Alamat aplikasi ini belum diizinkan Firebase. Untuk masuk dari HP, gunakan domain HTTPS yang sudah didaftarkan di Firebase Authentication.";
  }
  if ("code" in cause && cause.code === "auth/network-request-failed") return "Koneksi ke Firebase gagal. Periksa internet lalu coba lagi.";
  if ("code" in cause && cause.code === "auth/operation-not-allowed") return "Metode masuk ini belum diaktifkan di Firebase Authentication.";
  if ("code" in cause && cause.code === "auth/email-already-in-use") return "Email ini sudah terdaftar. Silakan masuk.";
  if ("code" in cause && cause.code === "auth/invalid-credential") return "Email atau password tidak cocok.";
  if ("code" in cause && cause.code === "auth/weak-password") return "Password terlalu pendek.";
  if ("code" in cause && cause.code === "auth/popup-closed-by-user") return "Jendela login Google ditutup sebelum selesai.";
  return cause.message;
}
