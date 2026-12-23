export const CATEGORIES = ["Jajan & Makan", "Transport", "Kebutuhan", "Hiburan", "Lainnya"] as const;
export type Parsed = { type: "income" | "expense"; amount: number; category: string; walletId: string | null };
type W = { id: string; name: string };

const UNIT: Record<string, number> = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6 };

function findAmount(text: string) {
  const found = [...text.matchAll(/(\d+(?:[.,]\d+)*)\s*(ribu|rb|juta|jt|k)?(?![a-z0-9])/g)].map(([, n, u]) => {
    const thousands = /^\d{1,3}([.,]\d{3})+$/.test(n);
    const value = Number(thousands ? n.replace(/[.,]/g, "") : n.replace(",", ".")) * (u ? UNIT[u] : 1);
    return { value: Math.round(value) || 0, unit: !!u };
  });
  const pool = found.some((f) => f.unit) ? found.filter((f) => f.unit) : found;
  return Math.max(0, ...pool.map((f) => f.value));
}

const words = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

export function findWallet(text: string, wallets: W[]) {
  const t = words(text);
  const full = wallets.filter((w) => t.includes(words(w.name))).sort((a, b) => b.name.length - a.name.length);
  if (full[0]) return full[0].id;
  const partial = wallets.filter((w) =>
    words(w.name).trim().split(" ").some((p) => p.length >= 3 && !["bank", "dompet"].includes(p) && t.includes(` ${p} `))
  );
  return partial.length === 1 ? partial[0].id : null;
}

const RULES: [string, RegExp][] = [
  ["Jajan & Makan", /\b(kopi|makan|minum|mcd|kfc|jajan|bakso|nasi|mie|ayam|teh|boba|snack|resto|gofood|grabfood|sarapan)/],
  ["Transport", /\b(bensin|pertalite|pertamax|parkir|tol|gojek|goride|gocar|grab|ojek|kereta|bus|tiket kereta)\b/],
  ["Hiburan", /\b(nonton|bioskop|game|netflix|spotify|konser|karaoke|liburan|wisata)/],
  ["Kebutuhan", /\b(belanja|sabun|listrik|air|pulsa|kuota|internet|kos|obat|indomaret|alfamart|laundry)\b/],
];

export function regexParse(raw: string, wallets: W[]): Parsed {
  const t = raw.toLowerCase();
  const income = /\b(uang masuk|duit masuk|pemasukan|gaji|gajian|bonus|terima|dapat|dapet|transferan)\b|^masuk\b/.test(t);
  return {
    type: income ? "income" : "expense",
    amount: findAmount(t),
    category: income ? "Lainnya" : RULES.find(([, r]) => r.test(t))?.[0] ?? "Lainnya",
    walletId: findWallet(t, wallets),
  };
}
