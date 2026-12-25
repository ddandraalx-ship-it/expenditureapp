export const CATEGORIES = ["Jajan & Makan", "Transport", "Kebutuhan", "Hiburan", "Lainnya"] as const;
export type Parsed = { type: "income" | "expense"; amount: number; category: string; walletId: string | null };
export type ParsedTransfer = {
  type: "transfer";
  amount: number;
  fee: number;
  sourceWalletId: string | null;
  destinationWalletId: string | null;
};
export type ParsedResult = Parsed | ParsedTransfer;
type W = { id: string; name: string };

const UNIT: Record<string, number> = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6 };
const WALLET_ALIASES: Record<string, string[]> = {
  shopeepay: ["spay", "shopay"],
  blu: ["blu bca"],
};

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
  const candidates = wallets.flatMap((wallet) => {
    const name = words(wallet.name);
    const compactName = name.replace(/\s/g, "");
    const aliases = Object.entries(WALLET_ALIASES)
      .filter(([canonical]) => compactName.includes(canonical))
      .flatMap(([, values]) => values);
    const matches = [
      ...(t.includes(name) ? [{ value: name, exact: true }] : []),
      ...aliases.map(words).filter((alias) => t.includes(alias)).map((value) => ({ value, exact: false })),
    ].filter((match) => match.value.length > 2);
    return matches.map((match) => ({ wallet, length: match.value.length, exact: match.exact }));
  }).sort((a, b) => Number(b.exact) - Number(a.exact) || b.length - a.length);
  const best = candidates[0];
  if (best) {
    const matches = new Set(candidates
      .filter((candidate) => candidate.exact === best.exact && candidate.length === best.length)
      .map((candidate) => candidate.wallet.id));
    return matches.size === 1 ? best.wallet.id : null;
  }
  const partial = wallets.filter((w) =>
    words(w.name).trim().split(" ").some((p) => p.length >= 3 && !["bank", "dompet"].includes(p) && t.includes(` ${p} `))
  );
  return partial.length === 1 ? partial[0].id : null;
}

export function regexParseTransfer(raw: string, wallets: W[]): ParsedTransfer | null {
  if (!/\b(tf|transfer|pindah(?:kan)?|kirim)\b/i.test(raw)) return null;

  const direction = raw.match(/\b(?:dari|dr|from)\s+(.+?)\s+\b(?:ke|to)\s+(.+)/i)
    ?? raw.match(/\b(.+?)\s+\b(?:ke|to)\s+(.+)/i);
  if (!direction) return null;

  const sourceWalletId = findWallet(direction[1], wallets);
  const destinationWalletId = sourceWalletId
    ? findWallet(direction[2], wallets.filter((wallet) => wallet.id !== sourceWalletId))
    : findWallet(direction[2], wallets);

  const feeMatch = raw.match(/\b(?:biaya(?:\s+admin)?|admin|fee)\b/i);
  const amountText = feeMatch ? raw.slice(0, feeMatch.index) : raw;
  const feeText = feeMatch ? raw.slice(feeMatch.index) : "";
  const amount = findAmount(amountText);
  const fee = feeText ? findAmount(feeText) : 0;
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1e12 || !Number.isInteger(fee) || fee < 0 || fee > 1e12) return null;

  return { type: "transfer", amount, fee, sourceWalletId, destinationWalletId };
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
