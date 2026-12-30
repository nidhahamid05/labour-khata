"use client"

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { inr } from "@/lib/utils"

export function ExpenseChart({ data }: { data: { day: string; amount: number }[] }) {
  return (
    <>
      <div className="h-56" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <YAxis width={44} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              tickFormatter={(v: number) => `₹${v / 1000}k`} />
            <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(v) => [inr.format(Number(v)), "Expense"]}
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "var(--foreground)" }} itemStyle={{ color: "var(--foreground)" }} />
            <Bar dataKey="amount" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Daily labour expense</caption>
        <tbody>{data.map((d) => <tr key={d.day}><th scope="row">{d.day}</th><td>{inr.format(d.amount)}</td></tr>)}</tbody>
      </table>
    </>
  )
}
