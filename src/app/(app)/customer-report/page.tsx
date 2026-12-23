import { T } from "@/i18n/client";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { money } from "@/lib/util";

type Row = { id: string; name: string; visits: number; spent: number; last_visit: string | null };
export default async function Page() {
  const { supabase, org } = await current();
  const { data, error } = await supabase.rpc("customer_report", { p_org: org });
  if (error) throw new Error("Hisobotni yuklab bo‘lmadi");
  const rows = data as Row[];
  const old = new Date(Date.now() - 60 * 86400000);
  const groups = [["Doimiy (3+ tashrif)", rows.filter((r) => r.visits >= 3).length, "text-emerald-700"], ["Yangi (1–2 tashrif)", rows.filter((r) => r.visits > 0 && r.visits < 3).length, "text-indigo-700"],
    ["60 kundan beri kelmagan", rows.filter((r) => r.last_visit && new Date(r.last_visit) < old).length, "text-red-700"]] as const;
  return <Shell title="Mijozlar tahlili">
    <dl className="grid gap-3 sm:grid-cols-3">{groups.map(([n, v, c]) => <div key={n} className="rounded-2xl border border-slate-200 bg-white p-4"><dt><T>{n}</T></dt><dd className={`text-3xl font-bold ${c}`}>{v}</dd></div>)}</dl>
    <h2><T>Eng qadrli mijozlar</T></h2>
    {rows.length ? <ul>{rows.slice(0, 20).map((r) => <li key={r.id} className="flex flex-wrap justify-between gap-2"><b>{r.name}</b><span>{r.visits} <T>tashrif</T>, <T>{money(r.spent)}</T></span></li>)}</ul> : <p><T>Hali mijoz yo‘q.</T></p>}
  </Shell>;
}
