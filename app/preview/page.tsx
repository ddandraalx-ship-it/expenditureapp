"use client";

import { useState } from "react";
import FinanceMarks from "@/components/FinanceMarks";
import WalletOpeningAnimation from "@/components/WalletOpeningAnimation";

export default function PreviewPage() {
  const [openingWallet, setOpeningWallet] = useState(false);

  return (
    <main className="space-y-5 py-6 sm:space-y-8 sm:py-10">
      <section className="surface p-5 sm:p-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-muted">Pratinjau · data contoh</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Dompetmu, lebih tertata.</h1>
          <p className="mt-3 max-w-xl text-sm text-muted">Lihat tampilan aplikasi tanpa masuk. Angka di halaman ini hanya contoh; latar bertekstur dengan cahaya yang bergerak lembut mengikuti tema terang maupun gelap.</p>
          <button type="button" className="btn mt-5" onClick={() => setOpeningWallet(true)} disabled={openingWallet}>
            Lihat animasi buka dompet
          </button>
        </div>
      </section>

      <section className="surface p-5 sm:p-8">
        <p className="text-sm text-muted">Total saldo dari 2 wallet</p>
        <p className="mt-2 break-words text-4xl font-semibold tracking-tight tabular-nums sm:text-6xl">Rp3.750.000</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <article className="rounded-xl border border-line p-4">
            <p className="text-sm text-muted">Dompet harian</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">Rp1.250.000</p>
          </article>
          <article className="rounded-xl border border-line p-4">
            <p className="text-sm text-muted">Tabungan</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">Rp2.500.000</p>
          </article>
        </div>
      </section>

      <section className="surface p-5 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-muted">Pratinjau · chat transfer</p>
        <h2 className="mt-2 text-xl font-semibold">Periksa sebelum saldo berubah</h2>
        <div className="mt-4 max-w-md rounded-2xl border border-line p-4">
          <p className="text-sm text-muted">Transfer internal · Blu → ShopeePay</p>
          <p className="mt-3 text-2xl font-semibold tabular-nums">Rp50.000</p>
          <p className="mt-1 text-sm text-muted">Biaya admin Rp1.000</p>
          <div className="mt-4 border-t border-line pt-3 text-sm">
            <p>Saldo Blu berkurang <strong>Rp51.000</strong></p>
            <p>Saldo ShopeePay bertambah <strong>Rp50.000</strong></p>
          </div>
          <p className="mt-3 text-xs text-muted">Contoh tampilan saja; transfer ini tidak mengirim uang sungguhan.</p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Ilustrasi pendukung per halaman</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { title: "Wallet", items: ["wallet", "piggyBank"] as const },
            { title: "Chat", items: ["cashNote", "cashStack"] as const },
            { title: "Dashboard", items: ["moneyBag", "spendingControl"] as const },
          ].map((tab) => (
            <article key={tab.title} className="surface flex items-center justify-between gap-3 p-4">
              <h3 className="font-semibold">{tab.title}</h3>
              <FinanceMarks items={tab.items} size="sm" />
            </article>
          ))}
        </div>
      </section>

      {openingWallet && <WalletOpeningAnimation onComplete={() => setOpeningWallet(false)} />}
    </main>
  );
}
