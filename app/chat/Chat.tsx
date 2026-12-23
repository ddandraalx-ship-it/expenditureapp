"use client";
import { increment, collection, doc, writeBatch } from "firebase/firestore";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CATEGORIES } from "@/lib/parse";
import { regexParse, type Parsed } from "@/lib/parse";

type Draft = Parsed & { id: string; rawInput: string };
type Item = Draft & { done?: string };
const CHIPS = [["Sendiri", "Sendiri"], ["Pacar", "Sama Pacar"], ["Teman", "Sama Teman"]] as const;

export default function Chat({ wallets }: { wallets: { id: string; name: string }[] }) {
  const { user, db } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const patch = (id: string, p: Partial<Item>) => setItems((all) => all.map((i) => (i.id === id ? { ...i, ...p } : i)));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true); setNote("");
    try {
      let p: Parsed;
      if (!navigator.onLine) {
        p = regexParse(text, wallets);
        setNote("Offline: memakai parser sederhana.");
      } else {
        try {
          const res = await fetch("/api/parse-transaction", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, wallets }),
          });
          if (!res.ok) throw new Error(`Parser gagal (${res.status}).`);
          p = await res.json() as Parsed;
        } catch (cause) {
          console.error(cause);
          p = regexParse(text, wallets);
          setNote("Parser online tidak tersedia; memakai parser sederhana.");
        }
      }
      setItems((all) => [...all, { ...p, walletId: p.walletId ?? "", rawInput: text, id: crypto.randomUUID() }]);
      setText("");
    } catch (cause) {
      setNote(`Gagal membaca transaksi: ${cause instanceof Error ? cause.message : "coba lagi."}`);
    }
    setBusy(false);
  }

  async function save(item: Item, tag: "Sendiri" | "Pacar" | "Teman") {
    if (!db || !user) return;
    setBusy(true);
    setNote("");
    const valid = ["income", "expense"].includes(item.type)
      && ["Sendiri", "Pacar", "Teman"].includes(tag)
      && (CATEGORIES as readonly string[]).includes(item.category)
      && Number.isInteger(item.amount) && item.amount > 0 && item.amount <= 1e12
      && /^[0-9a-f-]{36}$/i.test(item.id)
      && item.walletId !== null
      && wallets.some((wallet) => wallet.id === item.walletId);
    if (!valid || !item.walletId) {
      setBusy(false);
      setNote("Lengkapi nominal dan wallet dulu.");
      return;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, "users", user.uid, "transactions", item.id), {
      walletId: item.walletId,
      type: item.type,
      amount: item.amount,
      category: item.category,
      contextTag: tag,
      rawInput: item.rawInput.slice(0, 200),
      createdAt: Date.now(),
    });
    batch.update(doc(db, "users", user.uid, "wallets", item.walletId), {
      balance: increment(item.type === "income" ? item.amount : -item.amount),
    });

    patch(item.id, { done: "Menunggu sinkronisasi" });
    setNote(navigator.onLine ? "Menyimpan transaksi…" : "Transaksi tersimpan offline, menunggu koneksi.");
    setBusy(false);
    void batch.commit().then(
      () => { patch(item.id, { done: tag }); setNote("Transaksi tersimpan dan tersinkron."); },
      (cause: unknown) => {
        patch(item.id, { done: undefined });
        setNote(`Gagal menyimpan transaksi: ${cause instanceof Error ? cause.message : "coba lagi."}`);
      },
    );
  }

  if (!wallets.length) return <p className="border border-line p-5">Buat wallet dulu di halaman Wallet.</p>;

  return (
    <section>
      <div className="space-y-4" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className="space-y-2">
            <p className="ml-auto w-fit max-w-[85%] break-words bg-fg px-4 py-2 text-bg">{i.rawInput}</p>
            <div className="surface w-full max-w-md space-y-3 p-4">
              {i.done ? (
                <p>Tersimpan: Rp{i.amount.toLocaleString("id-ID")}, {i.done}</p>
              ) : (
                <>
                  <p className="text-sm text-muted">{i.type === "income" ? "Pemasukan" : "Pengeluaran"} dari teks “{i.rawInput}”</p>
                  <input type="number" min="1" aria-label="Nominal" value={i.amount || ""} placeholder="Nominal (Rp)" onChange={(e) => patch(i.id, { amount: Math.round(Number(e.target.value)) })} className="field text-2xl font-semibold" />
                  <div className="grid grid-cols-2 gap-2">
                    <select aria-label="Kategori" value={i.category} onChange={(e) => patch(i.id, { category: e.target.value })} className="field bg-bg">
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    <select aria-label="Wallet" value={i.walletId ?? ""} onChange={(e) => patch(i.id, { walletId: e.target.value })} className="field bg-bg">
                      <option value="">Pilih wallet</option>
                      {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(i.type === "income" ? [["Sendiri", "Simpan pemasukan"] as const] : CHIPS).map(([tag, label]) => (
                      <button key={tag} disabled={busy || !i.walletId || !i.amount} onClick={() => save(i, tag)} className="rounded-full border border-fg px-4 py-2 text-sm hover:bg-fg hover:text-bg disabled:opacity-40">{label}</button>
                    ))}
                    <button disabled={busy} onClick={() => setItems((all) => all.filter((x) => x.id !== i.id))} className="px-2 text-sm underline">Batal</button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="sticky bottom-0 z-10 flex gap-2 border-t border-line py-3" style={{ background: "var(--bg)" }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="kopi kenangan 20rb pake gopay" aria-label="Tulis transaksi" className="field min-w-0" />
        <button disabled={busy} className="btn shrink-0 disabled:opacity-50">Kirim</button>
      </form>
      <p role="status" className="min-h-6 text-sm">{note}</p>
    </section>
  );
}
