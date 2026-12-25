import { NextResponse } from "next/server";
import { CATEGORIES, Parsed, regexParse, regexParseTransfer } from "@/lib/parse";

async function geminiParse(text: string, wallets: { id: string; name: string }[]): Promise<Parsed> {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    signal: AbortSignal.timeout(6000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `Ekstrak satu transaksi dari kalimat bahasa Indonesia sehari-hari. rb/k = ribu, jt = juta. amount dalam Rupiah penuh, 0 jika tidak ada. wallet: salin persis dari daftar ${JSON.stringify(wallets.map((w) => w.name))}, atau string kosong jika tidak disebut. Pengeluaran bersama pacar tetap Jajan & Makan atau Hiburan. Pemasukan berkategori Lainnya.` }] },
      contents: [{ role: "user", parts: [{ text }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            type: { type: "STRING", enum: ["income", "expense"] },
            amount: { type: "NUMBER" },
            category: { type: "STRING", enum: [...CATEGORIES] },
            wallet: { type: "STRING" },
          },
          required: ["type", "amount", "category", "wallet"],
        },
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json();
  const out = JSON.parse(data.candidates[0].content.parts.map((p: { text?: string }) => p.text ?? "").join(""));
  if (!["income", "expense"].includes(out.type) || !CATEGORIES.includes(out.category) || !(out.amount > 0)) throw new Error("Hasil tidak valid");
  return { type: out.type, amount: Math.round(out.amount), category: out.category, walletId: wallets.find((w) => w.name === out.wallet)?.id ?? null };
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const text = String(body?.text ?? "").trim().slice(0, 200);
  if (!text) return NextResponse.json({ error: "Teks kosong" }, { status: 400 });
  const wallets = Array.isArray(body?.wallets)
    ? body.wallets.filter((wallet: unknown): wallet is { id: string; name: string } =>
        typeof wallet === "object" && wallet !== null
        && "id" in wallet && typeof wallet.id === "string" && wallet.id.length <= 128
        && "name" in wallet && typeof wallet.name === "string" && wallet.name.length <= 40)
    : [];

  const transfer = regexParseTransfer(text, wallets);
  if (transfer) return NextResponse.json({ ...transfer, rawInput: text, source: "regex" });

  let parsed: Parsed | null = null;
  let source = "gemini";
  if (process.env.GEMINI_API_KEY) {
    parsed = await geminiParse(text, wallets).catch((cause: unknown) => {
      console.error(cause instanceof Error ? cause.message : cause);
      return null;
    });
  }
  if (!parsed) { parsed = regexParse(text, wallets); source = "regex"; }
  if (!parsed.walletId && wallets.length === 1) parsed.walletId = wallets[0].id;
  return NextResponse.json({ ...parsed, rawInput: text, source });
}
