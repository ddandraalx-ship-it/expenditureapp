"use server";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { CATEGORIES } from "@/lib/parse";

export type Draft = { id: string; type: "income" | "expense"; amount: number; category: string; walletId: string; rawInput: string };

export async function saveTransaction(d: Draft, contextTag: "Sendiri" | "Pacar" | "Teman") {
  const ok = ["income", "expense"].includes(d.type) && ["Sendiri", "Pacar", "Teman"].includes(contextTag)
    && (CATEGORIES as readonly string[]).includes(d.category) && Number.isInteger(d.amount) && d.amount > 0 && d.amount <= 1e12
    && d.walletId && /^[0-9a-f-]{36}$/.test(d.id);
  if (!ok) return { error: "Lengkapi nominal dan wallet dulu." };
  try {
    await prisma.$transaction([
      prisma.transaction.create({ data: { id: d.id, walletId: d.walletId, type: d.type, amount: d.amount, category: d.category, contextTag, rawInput: d.rawInput.slice(0, 200) } }),
      prisma.wallet.update({ where: { id: d.walletId }, data: { balance: d.type === "income" ? { increment: d.amount } : { decrement: d.amount } } }),
    ]);
  } catch (e) {
    // id sama = sudah pernah tersimpan, saldo tidak diubah dua kali
    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) return { error: "Gagal menyimpan. Coba lagi." };
  }
  revalidatePath("/");
  revalidatePath("/chat");
  return { error: null };
}
