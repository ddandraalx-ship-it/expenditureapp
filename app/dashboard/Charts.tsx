"use client";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function SpendChart({ data }: { data: { name: string; total: number }[] }) {
  const max = Math.max(...data.map((d) => d.total), 0);
  const rupiah = (v: number) => `Rp${v.toLocaleString("id-ID")}`;
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 48)}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 8 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" width={104} tickLine={false} axisLine={{ stroke: "var(--line)" }} tick={{ fill: "var(--fg)", fontSize: 12 }} />
        <Tooltip cursor={false} formatter={(v) => [rupiah(Number(v)), "Total"]} contentStyle={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 2 }} itemStyle={{ color: "var(--fg)" }} labelStyle={{ color: "var(--fg)" }} />
        <Bar dataKey="total" barSize={18} isAnimationActive={false}>
          {data.map((d) => <Cell key={d.name} fill={d.total === max && max > 0 ? "var(--fg)" : "var(--muted)"} fillOpacity={d.total === max ? 1 : 0.45} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
