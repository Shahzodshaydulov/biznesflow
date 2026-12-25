import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import Link from "next/link";
import { MoneyChart, StatusChart, type Day } from "@/lib/charts";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";

type Stats = { revenue: number; expenses: number; total: number; completed: number; cancelled: number; customers: number; top: { name: string; count: number }[] };
const iso = (d: Date) => d.toISOString().slice(0, 10);

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const q = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const ago = (n: number) => iso(new Date(Date.parse(today) - n * 86400000));
  const valid = (s?: string) => !!s && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s));
  const from = valid(q.from) ? q.from! : ago(29), to = valid(q.to) ? q.to! : today;
  const { supabase, org } = await current();
  const { data, error } = await supabase.rpc("stats", { p_org: org, p_from: from, p_to: to });
  if (error) throw new Error("Statistikani yuklab bo‘lmadi");
  const s = data as Stats;
  const daily = await supabase.rpc("daily_stats", { p_org: org, p_from: from, p_to: to });
  if (daily.error) throw new Error("Grafikni yuklab bo‘lmadi");
  const length = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const shift = (d: string) => iso(new Date(Date.parse(d) - length * 86400000));
  const [before, upcoming] = await Promise.all([
    supabase.rpc("stats", { p_org: org, p_from: shift(from), p_to: shift(to) }),
    supabase.from("appointments").select("id,starts_at,customers(full_name)").eq("organization_id", org).in("status", ["pending", "confirmed"])
      .gte("starts_at", `${today}T00:00:00+05:00`).lte("starts_at", `${today}T23:59:59+05:00`).order("starts_at").limit(8),
  ]);
  const old = before.data as Stats | null;
  const pairs: Record<string, [number, number]> = old ? { "Tushum": [s.revenue, old.revenue], "Xarajat": [s.expenses, old.expenses], "Yozuvlar": [s.total, old.total] } : {};
  const delta = (name: string) => {
    const p = pairs[name];
    if (!p || !p[1]) return null;
    const change = Math.round(((p[0] - p[1]) / p[1]) * 100);
    return <dd className="mt-1 text-xs opacity-80">{change >= 0 ? "▲" : "▼"} {Math.abs(change)}% <T>oldingi davrga nisbatan</T></dd>;
  };
  const money = (n: number) => `${Number(n).toLocaleString("ru-RU")} so‘m`;
  const cards = [["Tushum", money(s.revenue)], ["Xarajat", money(s.expenses)], ["Sof foyda", money(s.revenue - s.expenses)],
    ["Yozuvlar", s.total], ["Bajarilgan", s.completed], ["Bekor qilingan", s.cancelled], ["Yangi mijozlar", s.customers]];
  const green = "border-emerald-200 bg-emerald-50 text-emerald-700", red = "border-red-200 bg-red-50 text-red-700", plain = "border-slate-200 bg-white";
  const tones: Record<string, string> = { "Tushum": green, "Xarajat": red, "Sof foyda": s.revenue - s.expenses < 0 ? red : green, "Bajarilgan": green, "Bekor qilingan": red, "Yozuvlar": "border-indigo-200 bg-indigo-50 text-indigo-700", "Yangi mijozlar": "border-sky-200 bg-sky-50 text-sky-700" };
  const periods = [["Bugun", today, today], ["Kecha", ago(1), ago(1)], ["7 kun", ago(6), today], ["30 kun", ago(29), today], ["Shu oy", `${today.slice(0, 8)}01`, today]];
  return <Shell title="Boshqaruv">
    <p className="flex flex-wrap gap-3">{periods.map(([n, a, b]) => <Link key={n} href={`/dashboard?from=${a}&to=${b}`} className="rounded-full border border-indigo-200 bg-white px-3 py-1 text-sm"><T>{n}</T></Link>)}</p>
    <form className="flex flex-wrap gap-2"><Input className="!w-auto" name="from" type="date" aria-label="Boshlanish" defaultValue={from} />
      <Input className="!w-auto" name="to" type="date" aria-label="Tugash" defaultValue={to} /><Submit className="!w-auto"><T>Ko‘rsatish</T></Submit></form>
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map(([n, v]) => <div key={n} className={`rounded-2xl border p-4 first:col-span-2 ${tones[String(n)] ?? plain}`}>
      <dt className="text-sm opacity-70"><T>{n}</T></dt><dd className="mt-1 text-2xl font-bold"><T>{String(v)}</T></dd>{delta(String(n))}</div>)}</dl>
    <h2 className="font-semibold"><T>Bugungi yozuvlar</T></h2>
    {upcoming.data?.length ? <ul>{upcoming.data.map((a) => <li key={a.id}><Link href="/appointments"><b>{new Date(a.starts_at).toLocaleTimeString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" })}</b> {(a as unknown as { customers: { full_name: string } | null }).customers?.full_name}</Link></li>)}</ul> : <p><T>Bugunga kutilayotgan yozuv yo‘q.</T></p>}
    <MoneyChart days={daily.data as Day[]} />
    <StatusChart total={s.total} completed={s.completed} cancelled={s.cancelled} />
    <h2 className="font-semibold"><T>Eng ko‘p tanlangan xizmatlar</T></h2>
    {s.top.length ? <ul>{s.top.map((t) => <li key={t.name}><div className="flex justify-between"><span>{t.name}</span><b>{t.count} <T>ta</T></b></div><div className="mt-2 h-2 rounded-full bg-indigo-500" style={{ width: `${(t.count / s.top[0].count) * 100}%` }} /></li>)}</ul> : <p><T>Bu davrda yozuv yo‘q.</T></p>}
  </Shell>;
}
