"use client";
import { increment, collection, doc, runTransaction, writeBatch } from "firebase/firestore";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CATEGORIES } from "@/lib/parse";
import { regexParse, regexParseTransfer, type Parsed, type ParsedTransfer } from "@/lib/parse";

type Draft = Parsed & { id: string; rawInput: string };
type TransferDraft = ParsedTransfer & { id: string; rawInput: string };
type Item = (Draft | TransferDraft) & { done?: string };
type ItemPatch = { amount?: number; fee?: number; category?: string; walletId?: string | null; sourceWalletId?: string | null; destinationWalletId?: string | null; done?: string };
const CHIPS = [["Sendiri", "Sendiri"], ["Pacar", "Sama Pacar"], ["Teman", "Sama Teman"]] as const;

type Wallet = { id: string; name: string; balance: number };

export default function Chat({ wallets }: { wallets: Wallet[] }) {
  const { user, db } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const patch = (id: string, p: ItemPatch) => setItems((all) => all.map((i) => {
    if (i.id !== id) return i;
    return i.type === "transfer" ? { ...i, ...p, type: "transfer" } : { ...i, ...p, type: i.type };
  }));

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true); setNote("");
    try {
      let p: Parsed | ParsedTransfer;
      const transfer = regexParseTransfer(text, wallets);
      if (transfer) {
        p = transfer;
      } else if (!navigator.onLine) {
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
          p = await res.json() as Parsed | ParsedTransfer;
        } catch (cause) {
          console.error(cause);
          p = regexParse(text, wallets);
          setNote("Parser online tidak tersedia; memakai parser sederhana.");
        }
      }
      const id = crypto.randomUUID();
      const draft: Item = p.type === "transfer"
        ? { ...p, rawInput: text, id }
        : { ...p, walletId: p.walletId ?? "", rawInput: text, id };
      setItems((all) => [...all, draft]);
      setText("");
    } catch (cause) {
      setNote(`Gagal membaca transaksi: ${cause instanceof Error ? cause.message : "coba lagi."}`);
    }
    setBusy(false);
  }

  async function save(item: Item, tag: "Sendiri" | "Pacar" | "Teman") {
    if (item.type === "transfer") return;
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

  async function saveTransfer(item: TransferDraft) {
    if (!db || !user || busy) return;
    const source = wallets.find((wallet) => wallet.id === item.sourceWalletId);
    const destination = wallets.find((wallet) => wallet.id === item.destinationWalletId);
    const debit = item.amount + item.fee;
    if (!source || !destination || source.id === destination.id
      || !Number.isInteger(item.amount) || item.amount <= 0
      || !Number.isInteger(item.fee) || item.fee < 0
      || !Number.isSafeInteger(debit) || debit > 1e12
      || !Number.isFinite(source.balance)) {
      setNote("Saldo wallet pengirim tidak cukup atau detail transfer belum valid.");
      return;
    }

    setBusy(true);
    setNote("");
    const sourceRef = doc(db, "users", user.uid, "wallets", source.id);
    const destinationRef = doc(db, "users", user.uid, "wallets", destination.id);
    const outgoingRef = doc(db, "users", user.uid, "transactions", `${item.id}-out`);
    const incomingRef = doc(db, "users", user.uid, "transactions", `${item.id}-in`);
    const createdAt = Date.now();
    try {
      await runTransaction(db, async (transaction) => {
        const [sourceSnapshot, destinationSnapshot, outgoingSnapshot, incomingSnapshot] = await Promise.all([
          transaction.get(sourceRef),
          transaction.get(destinationRef),
          transaction.get(outgoingRef),
          transaction.get(incomingRef),
        ]);
        if (outgoingSnapshot.exists() && incomingSnapshot.exists()) return;
        if (outgoingSnapshot.exists() || incomingSnapshot.exists()) {
          throw new Error("Catatan transfer tidak lengkap; hubungi dukungan sebelum mencoba lagi.");
        }
        if (!sourceSnapshot.exists() || !destinationSnapshot.exists()) {
          throw new Error("Wallet transfer tidak ditemukan.");
        }
        const sourceBalance = Number(sourceSnapshot.get("balance"));
        const destinationBalance = Number(destinationSnapshot.get("balance"));
        if (!Number.isFinite(sourceBalance) || sourceBalance < debit) {
          throw new Error("Saldo wallet pengirim tidak cukup untuk nominal dan biaya admin.");
        }
        if (!Number.isFinite(destinationBalance) || destinationBalance + item.amount > 1e12) {
          throw new Error("Saldo wallet penerima melewati batas yang didukung.");
        }

        transaction.set(outgoingRef, {
          walletId: source.id,
          counterpartyWalletId: destination.id,
          transferId: item.id,
          type: "transfer_out",
          amount: item.amount,
          fee: item.fee,
          category: "Transfer",
          contextTag: "Sendiri",
          rawInput: item.rawInput.slice(0, 200),
          createdAt,
        });
        transaction.set(incomingRef, {
          walletId: destination.id,
          counterpartyWalletId: source.id,
          transferId: item.id,
          type: "transfer_in",
          amount: item.amount,
          fee: 0,
          category: "Transfer",
          contextTag: "Sendiri",
          rawInput: item.rawInput.slice(0, 200),
          createdAt,
        });
        transaction.update(sourceRef, { balance: sourceBalance - debit });
        transaction.update(destinationRef, { balance: destinationBalance + item.amount });
      });
      patch(item.id, { done: "Transfer tersimpan" });
      setNote("Transfer tersimpan dan saldo kedua wallet sudah diperbarui.");
    } catch (cause) {
      setNote(`Gagal menyimpan transfer: ${cause instanceof Error ? cause.message : "coba lagi."}`);
    } finally {
      setBusy(false);
    }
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
                <p>{i.type === "transfer"
                  ? `${i.done}: Rp${i.amount.toLocaleString("id-ID")} ke ${wallets.find((wallet) => wallet.id === i.destinationWalletId)?.name ?? "wallet penerima"}`
                  : `Tersimpan: Rp${i.amount.toLocaleString("id-ID")}, ${i.done}`}</p>
              ) : i.type === "transfer" ? (
                <>
                  <p className="text-sm text-muted">Periksa transfer sebelum mengubah saldo.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <select aria-label="Wallet pengirim" value={i.sourceWalletId ?? ""} onChange={(e) => patch(i.id, { sourceWalletId: e.target.value })} className="field bg-bg">
                      <option value="">Dari wallet</option>
                      {wallets.map((wallet) => <option key={wallet.id} value={wallet.id}>{wallet.name}</option>)}
                    </select>
                    <select aria-label="Wallet penerima" value={i.destinationWalletId ?? ""} onChange={(e) => patch(i.id, { destinationWalletId: e.target.value })} className="field bg-bg">
                      <option value="">Ke wallet</option>
                      {wallets.map((wallet) => <option key={wallet.id} value={wallet.id}>{wallet.name}</option>)}
                    </select>
                  </div>
                  <label className="block text-sm">Nominal diterima
                    <input type="number" min="1" aria-label="Nominal transfer" value={i.amount || ""} onChange={(e) => patch(i.id, { amount: Math.round(Number(e.target.value)) })} className="field mt-1 text-xl font-semibold" />
                  </label>
                  <label className="block text-sm">Biaya admin
                    <input type="number" min="0" aria-label="Biaya admin" value={i.fee || ""} onChange={(e) => patch(i.id, { fee: Math.round(Number(e.target.value)) })} className="field mt-1" />
                  </label>
                  <p className="text-sm text-muted">
                    Pengirim berkurang Rp{(i.amount + i.fee).toLocaleString("id-ID")}; penerima bertambah Rp{i.amount.toLocaleString("id-ID")}.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button disabled={busy || !i.sourceWalletId || !i.destinationWalletId || i.amount <= 0} onClick={() => saveTransfer(i)} className="btn text-sm disabled:opacity-40">Konfirmasi transfer</button>
                    <button disabled={busy} onClick={() => setItems((all) => all.filter((x) => x.id !== i.id))} className="px-2 text-sm underline">Batal</button>
                  </div>
                </>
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
