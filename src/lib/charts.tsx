import { T } from "@/i18n/client";
export type Day = { day: string; revenue: number; expenses: number };
const money = (n: number) => `${Number(n).toLocaleString("ru-RU")} so‘m`;
const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

export function MoneyChart({ days }: { days: Day[] }) {
  const max = Math.max(...days.map((d) => Math.max(d.revenue, d.expenses)), 0);
  const short = (s: string) => `${s.slice(8)}.${s.slice(5, 7)}`;
  return <section className={card}>
    <h2><T>Tushum va xarajat</T></h2>
    <p className="mb-3 flex gap-4 text-sm"><span className="text-emerald-700"><T>■ Tushum</T></span><span className="text-red-600"><T>■ Xarajat</T></span></p>
    {!max ? <p><T>Bu davrda pul harakati yo‘q.</T></p> : <>
      <p className="text-sm text-slate-500"><T>Eng yuqori kun:</T> <T>{money(max)}</T></p>
      <div className="overflow-x-auto"><div className="flex h-52 items-end gap-1 border-b border-slate-200" style={{ minWidth: days.length * 12 }}>
        {days.map((d) => <div key={d.day} title={`${short(d.day)}: +${Number(d.revenue).toLocaleString("ru-RU")} / −${Number(d.expenses).toLocaleString("ru-RU")}`} className="flex h-full flex-1 items-end justify-center gap-px rounded-t hover:bg-slate-100">
          <div className="w-1/2 max-w-6 rounded-t bg-emerald-500" style={{ height: `${(d.revenue / max) * 100}%` }} />
          <div className="w-1/2 max-w-6 rounded-t bg-red-500" style={{ height: `${(d.expenses / max) * 100}%` }} />
        </div>)}
      </div></div>
      <p className="mt-1 flex justify-between text-sm text-slate-500"><span>{short(days[0].day)}</span><span>{short(days[days.length - 1].day)}</span></p>
    </>}
  </section>;
}

export function StatusChart({ total, completed, cancelled }: { total: number; completed: number; cancelled: number }) {
  const a = total ? (completed / total) * 100 : 0, b = total ? a + (cancelled / total) * 100 : 0;
  const rows = [["Bajarilgan", completed, "bg-emerald-500"], ["Bekor qilingan", cancelled, "bg-red-500"], ["Boshqa holat", total - completed - cancelled, "bg-indigo-400"]] as const;
  return <section className={card}>
    <h2 className="mb-3"><T>Yozuvlar holati</T></h2>
    {!total ? <p><T>Bu davrda yozuv yo‘q.</T></p> : <div className="flex flex-wrap items-center gap-6">
      <div className="grid h-36 w-36 place-items-center rounded-full" style={{ background: `conic-gradient(#10b981 0 ${a}%, #ef4444 ${a}% ${b}%, #818cf8 ${b}% 100%)` }}>
        <div className="grid h-24 w-24 place-items-center rounded-full bg-white text-2xl font-bold">{total}</div></div>
      <div className="space-y-2">{rows.map(([name, n, color]) => <p key={name} className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full ${color}`} /><T>{name}</T>: <b><T>{n}</T></b></p>)}</div>
    </div>}
  </section>;
}
