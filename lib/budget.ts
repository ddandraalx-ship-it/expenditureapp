export const SPEND_RATIO = 0.75; // 25% diamankan sebagai buffer
const WIB = 7 * 3600_000;
export const rp = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

export function monthInfo(now = new Date()) {
  const d = new Date(now.getTime() + WIB);
  const y = d.getUTCFullYear(), m = d.getUTCMonth();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return {
    start: new Date(Date.UTC(y, m, 1) - WIB),
    end: new Date(Date.UTC(y, m + 1, 1) - WIB),
    daysLeft: days - d.getUTCDate() + 1, // termasuk hari ini
  };
}

// Dasar = saldo sekarang + yang sudah keluar, supaya pengeluaran tidak dipotong dua kali.
export function budget(balance: number, spent: number, daysLeft: number) {
  const limit = Math.max(0, (balance + spent) * SPEND_RATIO);
  const remaining = limit - spent;
  return { limit, remaining, daily: Math.max(0, remaining) / daysLeft };
}

type Row = { category: string; contextTag: string; amount: number };
export function sumBy(rows: Row[], key: (r: Row) => string) {
  const map = new Map<string, number>();
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + r.amount);
  return [...map].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
}

const who = (c: string) => (c === "Sendiri" ? "Sendiri" : `Sama ${c}`);

export function advice(rows: Row[], remaining: number, daysLeft: number) {
  if (!rows.length) return "Belum ada pengeluaran bulan ini. Catat lewat Chat, saran akan muncul di sini.";
  const top = sumBy(rows, (r) => `${r.category}|${r.contextTag}`)[0];
  const [category, context] = top.name.split("|");
  const lead = `Pengeluaran terbesarmu ada di ${category} (${who(context)}), ${rp(top.total)} bulan ini.`;
  if (remaining <= 0) return `${lead} Budget bulan ini sudah habis, jadi tunda pengeluaran yang tidak wajib sampai bulan depan.`;
  const share = top.total / rows.reduce((s, r) => s + r.amount, 0);
  const days = Math.min(7, daysLeft);
  const cap = Math.floor(((remaining / daysLeft) * days * share) / 5000) * 5000;
  const period = daysLeft >= 7 ? "per minggu" : "sampai akhir bulan";
  const limit = cap > 0 ? `Batasi maksimal ${rp(cap)} ${period} agar sisa saldo aman.` : "Sisa budget tipis, sebaiknya tahan dulu pos ini.";
  const tip = category === "Jajan & Makan" && context === "Pacar" ? " Coba selingi dengan masak bareng atau sepakati giliran traktir." : "";
  return `${lead} ${limit}${tip}`;
}
