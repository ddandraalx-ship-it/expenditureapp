"use client";

import { collection, doc, onSnapshot, orderBy, query, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import FinanceMarks from "@/components/FinanceMarks";
import WalletFields from "@/components/WalletFields";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthProvider";

export const dynamic = "force-dynamic";
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

type Wallet = { id: string; name: string; balance: number; colorAccent: string; createdAt: number };

export default function Home() {
  return <AuthGate><WalletPage /></AuthGate>;
}

function WalletPage() {
  const { user, db } = useAuth();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db || !user) return;
    const walletsRef = collection(db, "users", user.uid, "wallets");
    return onSnapshot(
      query(walletsRef, orderBy("createdAt", "asc")),
      (snapshot) => {
        setWallets(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Wallet)));
        setLoading(false);
        setError("");
      },
      (cause) => {
        setError(`Gagal memuat wallet: ${cause.message}`);
        setLoading(false);
      },
    );
  }, [db, user]);

  function save(form: HTMLFormElement, id?: string) {
    if (!db || !user) return;
    const values = new FormData(form);
    const name = String(values.get("name") ?? "").trim().slice(0, 40);
    const colorAccent = String(values.get("color") ?? "");
    if (!name || !/^#[0-9a-f]{6}$/i.test(colorAccent)) {
      setNote("Isi nama wallet dan pilih warna yang valid.");
      return;
    }

    const walletRef = id
      ? doc(db, "users", user.uid, "wallets", id)
      : doc(collection(db, "users", user.uid, "wallets"));
    const data = id
      ? { name, colorAccent }
      : {
          name,
          colorAccent,
          balance: Number(values.get("balance") || 0),
          createdAt: Date.now(),
        };
    const balance = "balance" in data ? data.balance ?? 0 : 0;
    if (!Number.isFinite(balance) || Math.abs(balance) > 1e12) {
      setNote("Saldo tidak valid.");
      return;
    }

    const write = setDoc(walletRef, data, { merge: true });
    form.reset();
    setNote(navigator.onLine ? "Menyimpan wallet…" : "Wallet disimpan di perangkat, menunggu koneksi.");
    void write.then(
      () => setNote("Wallet tersimpan dan tersinkron."),
      (cause: unknown) => setNote(`Gagal menyimpan wallet: ${cause instanceof Error ? cause.message : "coba lagi."}`),
    );
  }

  if (!user || !db) return null;
  const total = wallets.reduce((sum, wallet) => sum + Number(wallet.balance), 0);

  return (
    <main className="pb-20">
      <section className="surface my-6 px-5 py-10 sm:my-10 sm:px-10 sm:py-16">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-muted">Total saldo dari {wallets.length} wallet</h1>
          <FinanceMarks items={["wallet", "piggyBank"]} />
        </div>
        <p className="mt-2 break-words text-4xl font-semibold tracking-tight tabular-nums sm:text-7xl">{rupiah.format(total)}</p>
      </section>

      <h2 className="mb-4 text-2xl font-semibold">Wallet</h2>
      {loading && <p className="mb-4 text-sm text-muted">Memuat data tersimpan…</p>}
      {error && <p className="mb-4 text-sm text-red-700" role="alert">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {wallets.map((wallet, index) => (
          <article key={wallet.id} className="surface flex min-h-56 flex-col p-5">
            <div className="flex items-center justify-between text-sm text-muted">
              <span>({index + 1})</span>
              <span className="h-3 w-10 rounded-full" style={{ background: wallet.colorAccent }} />
            </div>
            <h3 className="mt-6 break-words text-lg">{wallet.name}</h3>
            <p className="break-words text-3xl font-semibold tabular-nums">{rupiah.format(wallet.balance)}</p>
            <details className="mt-auto pt-6">
              <summary className="cursor-pointer text-sm underline">Edit wallet</summary>
              <form onSubmit={(event) => { event.preventDefault(); save(event.currentTarget, wallet.id); }} className="mt-3 space-y-2">
                <WalletFields name={wallet.name} color={wallet.colorAccent} />
                <button className="btn text-sm">Simpan perubahan</button>
              </form>
            </details>
          </article>
        ))}
        <form onSubmit={(event) => { event.preventDefault(); save(event.currentTarget); }} className="surface flex flex-col justify-end gap-3 p-5">
          <h3 className="text-lg">{wallets.length ? "Wallet baru" : "Buat wallet pertamamu"}</h3>
          <WalletFields />
          <input name="balance" type="number" step="1" placeholder="Saldo awal (Rp)" aria-label="Saldo awal" className="field" />
          <button className="btn">Tambah wallet</button>
        </form>
      </div>
      <p role="status" className="mt-4 min-h-6 text-sm">{note}</p>
    </main>
  );
}
