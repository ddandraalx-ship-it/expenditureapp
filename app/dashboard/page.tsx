"use client";

import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthProvider";
import FinanceMarks from "@/components/FinanceMarks";
import { advice, budget, monthInfo, rp, sumBy } from "@/lib/budget";
import SpendChart from "./Charts";

export const dynamic = "force-dynamic";

type Wallet = { balance: number };
type Transaction = { type: string; category: string; contextTag: string; amount: number; createdAt: number };

export default function Dashboard() {
  return <AuthGate><DashboardContent /></AuthGate>;
}

function DashboardContent() {
  const { user, db } = useAuth();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!db || !user) return;
    let walletsLoaded = false;
    let transactionsLoaded = false;
    const finishLoading = () => setLoading(!(walletsLoaded && transactionsLoaded));
    const stopWallets = onSnapshot(
      collection(db, "users", user.uid, "wallets"),
      (snapshot) => {
        setWallets(snapshot.docs.map((item) => item.data() as Wallet));
        walletsLoaded = true;
        finishLoading();
        setError("");
      },
      (cause) => { setError(`Gagal memuat wallet: ${cause.message}`); setLoading(false); },
    );
    const stopTransactions = onSnapshot(
      query(collection(db, "users", user.uid, "transactions"), orderBy("createdAt", "desc")),
      (snapshot) => {
        setTransactions(snapshot.docs.map((item) => item.data() as Transaction));
        transactionsLoaded = true;
        finishLoading();
        setError("");
      },
      (cause) => { setError(`Gagal memuat transaksi: ${cause.message}`); setLoading(false); },
    );
    return () => { stopWallets(); stopTransactions(); };
  }, [db, user]);

  const { start, end, daysLeft } = monthInfo();
  const rows = useMemo(
    () => transactions
      .filter((item) => item.type === "expense" && item.createdAt >= start.getTime() && item.createdAt < end.getTime())
      .map((item) => ({ category: item.category, contextTag: item.contextTag, amount: Number(item.amount) })),
    [transactions, start, end],
  );

  if (!user || !db) return null;
  const balance = wallets.reduce((sum, wallet) => sum + Number(wallet.balance), 0);
  const spent = rows.reduce((sum, row) => sum + row.amount, 0);
  const currentBudget = budget(balance, spent, daysLeft);
  const categories = sumBy(rows, (row) => row.category);
  const byContext = sumBy(rows, (row) => row.contextTag);
  const contexts = ["Sendiri", "Pacar", "Teman"].map((context) => ({
    name: context === "Sendiri" ? context : `Sama ${context}`,
    total: byContext.find((item) => item.name === context)?.total ?? 0,
  }));
  const topContext = [...contexts].sort((a, b) => b.total - a.total)[0];

  return (
    <main className="space-y-5 py-6 sm:space-y-10 sm:py-10">
      {loading && <p className="text-sm text-muted">Memuat data tersimpan…</p>}
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      <section className="surface p-5 sm:p-10">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-muted">Batas pengeluaran harian, {daysLeft} hari tersisa</h1>
          <FinanceMarks items={["moneyBag", "spendingControl"]} />
        </div>
        <p className="mt-2 break-words text-4xl font-semibold tracking-tight tabular-nums sm:text-7xl">{rp(currentBudget.daily)}</p>
        <dl className="mt-8 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
          {[["Budget bulan ini (75%)", currentBudget.limit], ["Sudah terpakai", spent], [currentBudget.remaining < 0 ? "Melebihi budget" : "Sisa budget", Math.abs(currentBudget.remaining)]].map(([label, value]) => (
            <div key={label as string}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{rp(value as number)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="surface p-5 sm:p-6">
        <h2 className="mb-2 text-xl font-semibold">Saran untukmu</h2>
        <p className="max-w-2xl text-lg">{advice(rows, currentBudget.remaining, daysLeft)}</p>
      </section>

      {rows.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {[
            { title: "Per kategori", top: categories[0], data: categories },
            { title: "Per konteks", top: topContext, data: contexts },
          ].map((chart) => (
            <section key={chart.title} className="surface min-w-0 p-4 sm:p-5">
              <h2 className="text-xl font-semibold">{chart.title}</h2>
              <p className="mb-4 text-sm text-muted">Paling menguras: {chart.top.name}, {rp(chart.top.total)} ({Math.round((chart.top.total / spent) * 100)}%)</p>
              <SpendChart data={chart.data} />
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
