import { T, Input, Select, Option } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { done, money, today } from "@/lib/util";

type Row = { id: string; name: string; branch: string | null; done: number; sales: number; adjust: number };
async function adjust(f: FormData) {
  "use server";
  const { supabase, org } = await current();
  const n = Math.round(Number(f.get("amount"))), reason = String(f.get("reason")).trim();
  const { error } = n > 0 && reason ? await supabase.from("staff_adjustments").insert({ organization_id: org, member_id: String(f.get("member")), amount_uzs: f.get("type") === "fine" ? -n : n, reason }) : { error: true };
  done("/staff-report", error);
}
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  const { supabase, org } = await current();
  const now = today();
  const { data, error } = await supabase.rpc("staff_report", { p_org: org, p_from: `${now.slice(0, 8)}01`, p_to: now });
  if (error) throw new Error("Hisobotni yuklab bo‘lmadi");
  const rows = data as Row[];
  const max = rows[0]?.sales ?? 0;
  return <Shell title="Xodimlar tahlili (shu oy)" msg={xabar}>
    {max > 0 && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"><T>🏆 Oyning eng ko‘p savdo qilgan xodimi: </T><b>{rows[0].name}</b>, <T>{money(max)}</T>. <T>Quyida unga bonus yozishingiz mumkin.</T></p>}
    <ul>{rows.map((r) => <li key={r.id}>
      <p className="flex flex-wrap justify-between gap-2"><b>{r.name}{r.branch && `, ${r.branch}`}</b><span>{r.done} <T>ta xizmat</T>, <T>{money(r.sales)}</T></span></p>
      <div className="my-2 h-2 rounded-full bg-indigo-500" style={{ width: max ? `${(r.sales / max) * 100}%` : 0 }} />
      {r.adjust !== 0 && <p className={r.adjust > 0 ? "text-emerald-700" : "text-red-700"}><T>{r.adjust > 0 ? "Bonus" : "Jarima"}</T> <T>(jami):</T> <T>{money(Math.abs(r.adjust))}</T></p>}
    </li>)}</ul>
    <h2><T>Bonus yoki jarima</T></h2>
    <form action={adjust} className="space-y-2">
      <Select name="member" aria-label="Xodim">{rows.map((r) => <Option key={r.id} value={r.id}>{r.name}</Option>)}</Select>
      <Select name="type" aria-label="Turi"><Option value="bonus">Bonus</Option><Option value="fine">Jarima</Option></Select>
      <Input name="amount" type="number" min="1" placeholder="Summa (so‘m)" aria-label="Summa" required />
      <Input name="reason" placeholder="Sababi" aria-label="Sababi" required />
      <Submit><T>Saqlash</T></Submit></form>
  </Shell>;
}
