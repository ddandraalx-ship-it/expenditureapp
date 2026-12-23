"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

function read(f: FormData) {
  const name = String(f.get("name") ?? "").trim().slice(0, 40);
  const color = String(f.get("color") ?? "");
  if (!name) throw new Error("Nama wallet wajib diisi");
  return { name, colorAccent: /^#[0-9a-f]{6}$/i.test(color) ? color : "#8A5A3B" };
}

export async function addWallet(f: FormData) {
  const balance = Number(f.get("balance") || 0);
  if (!Number.isFinite(balance) || Math.abs(balance) > 1e12) throw new Error("Saldo tidak valid");
  await prisma.wallet.create({ data: { ...read(f), balance } });
  revalidatePath("/");
}

export async function editWallet(id: string, f: FormData) {
  await prisma.wallet.update({ where: { id }, data: read(f) });
  revalidatePath("/");
}
