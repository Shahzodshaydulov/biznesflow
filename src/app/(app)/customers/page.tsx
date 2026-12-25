import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import Link from "next/link";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { save, remove } from "@/app/crud";

const SIZE = 20;
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string; edit?: string; q?: string; page?: string }> }) {
  const { xabar, edit, q = "", page = "1" } = await searchParams;
  const n = Math.max(1, parseInt(page) || 1);
  const { supabase, org } = await current();
  const term = q.replace(/[,()%*\\"]/g, "").trim();
  let query = supabase.from("customers").select("id,full_name,phone,notes", { count: "exact" }).eq("organization_id", org);
  if (term) query = query.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data, count, error } = await query.order("created_at", { ascending: false }).range((n - 1) * SIZE, n * SIZE - 1);
  if (error) throw new Error("Mijozlarni yuklab bo‘lmadi");
  const item = data.find((c) => c.id === edit);
  const url = (p: number) => `/customers?q=${encodeURIComponent(q)}&page=${p}`;
  return <Shell title="Mijozlar" msg={xabar}>
    <details className="add" key={item?.id ?? "new"} open={!!item}><summary>+ <T>Mijoz qo‘shish</T></summary>
    <form key={item?.id ?? "new"} action={save.bind(null, "customers", item?.id ?? null)} className="space-y-2">
      <Input name="full_name" placeholder="Ism va familiya" aria-label="Ism" defaultValue={item?.full_name} required />
      <Input name="phone" type="tel" placeholder="+998901234567" aria-label="Telefon" defaultValue={item?.phone} required />
      <Input name="notes" placeholder="Izoh" aria-label="Izoh" defaultValue={item?.notes ?? ""} />
      <Submit><T>{item ? "O‘zgarishni saqlash" : "Mijoz qo‘shish"}</T></Submit>
    </form></details>
    <form className="flex gap-2"><Input name="q" placeholder="Ism yoki telefon bo‘yicha qidirish" aria-label="Qidirish" defaultValue={q} /><Submit className="!w-auto"><T>Qidirish</T></Submit></form>
    {!data.length && <p><T>{term ? "Hech kim topilmadi." : "Hali mijoz yo‘q."}</T></p>}
    <ul className="divide-y divide-slate-200">{data.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
      <span className="flex-1">{c.full_name}, {c.phone}</span>
      <Link href={`${url(n)}&edit=${c.id}`}><T>Tahrirlash</T></Link>
      <details><summary><T>O‘chirish</T></summary><form action={remove.bind(null, "customers", c.id)}><Submit><T>Ha, o‘chirilsin</T></Submit></form></details>
    </li>)}</ul>
    <p className="flex gap-4">{n > 1 && <Link href={url(n - 1)}><T>Oldingi</T></Link>}{n * SIZE < (count ?? 0) && <Link href={url(n + 1)}><T>Keyingi</T></Link>}</p>
  </Shell>;
}
