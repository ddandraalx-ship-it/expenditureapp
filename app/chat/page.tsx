"use client";

import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthProvider";
import FinanceMarks from "@/components/FinanceMarks";
import Chat from "./Chat";

export const dynamic = "force-dynamic";

type Wallet = { id: string; name: string; balance: number };
type Transaction = {
  id: string;
  walletId: string;
  type: "income" | "expense" | "transfer_out" | "transfer_in";
  amount: number;
  fee?: number;
  counterpartyWalletId?: string;
  category: string;
  contextTag: string;
  rawInput: string;
  createdAt: number;
};

export default function ChatPage() {
  return <AuthGate><ChatContent /></AuthGate>;
}

function ChatContent() {
  const { user, db } = useAuth();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db || !user) return;
    let walletsLoaded = false;
    let historyLoaded = false;
    const finishLoading = () => setLoading(!(walletsLoaded && historyLoaded));
    const stopWallets = onSnapshot(
      query(collection(db, "users", user.uid, "wallets"), orderBy("createdAt", "asc")),
      (snapshot) => {
        setWallets(snapshot.docs.map((item) => ({
          id: item.id,
          name: String(item.get("name") ?? ""),
          balance: Number(item.get("balance") ?? 0),
        })));
        walletsLoaded = true;
        finishLoading();
        setError("");
      },
      (cause) => { setError(`Gagal memuat wallet: ${cause.message}`); setLoading(false); },
    );
    const stopHistory = onSnapshot(
      query(collection(db, "users", user.uid, "transactions"), orderBy("createdAt", "desc"), limit(20)),
      (snapshot) => {
        setHistory(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Transaction)));
        historyLoaded = true;
        finishLoading();
        setError("");
      },
      (cause) => { setError(`Gagal memuat riwayat: ${cause.message}`); setLoading(false); },
    );
    return () => { stopWallets(); stopHistory(); };
  }, [db, user]);

  if (!user || !db) return null;

  return (
    <main className="mx-auto max-w-2xl py-6 sm:py-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Catat transaksi</h1>
        <FinanceMarks items={["cashNote", "cashStack"]} />
      </div>
      {error && <p className="mb-4 text-sm text-red-700" role="alert">{error}</p>}
      {loading ? <p className="text-sm text-muted">Memuat data tersimpan…</p> : <Chat wallets={wallets} />}
      <h2 className="mb-3 mt-10 text-2xl font-semibold">Riwayat terbaru</h2>
      {!loading && !history.length && <p className="mb-3 text-muted">Belum ada transaksi. Tulis yang pertama di kolom chat.</p>}
      <ul className="space-y-2">
        {history.map((transaction) => (
          <li key={transaction.id} className="surface p-4">
            <div className="flex justify-between gap-3">
              <p className="min-w-0 break-words">{transaction.rawInput}</p>
              <p className="shrink-0 font-semibold tabular-nums">{transaction.type === "income" || transaction.type === "transfer_in" ? "+" : "−"}Rp{Number(transaction.amount).toLocaleString("id-ID")}</p>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="border border-line px-2 py-1">{transaction.type === "income" ? "Pemasukan" : transaction.type === "transfer_out" ? "Transfer keluar" : transaction.type === "transfer_in" ? "Transfer masuk" : transaction.category}</span>
              {transaction.type === "expense" && <span className="border border-line px-2 py-1">{transaction.contextTag}</span>}
              <span className="text-muted">{wallets.find((wallet) => wallet.id === transaction.walletId)?.name ?? "Wallet"}, {new Date(transaction.createdAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}</span>
            </div>
            {transaction.type === "transfer_out" && (transaction.fee ?? 0) > 0 && (
              <p className="mt-2 text-xs text-muted">Biaya admin Rp{Number(transaction.fee).toLocaleString("id-ID")}; total saldo berkurang Rp{(Number(transaction.amount) + Number(transaction.fee)).toLocaleString("id-ID")}.</p>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
