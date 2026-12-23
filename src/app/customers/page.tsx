import { Submit } from "@/lib/submit";
import Link from "next/link";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { save, remove } from "../crud";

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
    <form key={item?.id ?? "new"} action={save.bind(null, "customers", item?.id ?? null)} className="space-y-2">
      <input name="full_name" placeholder="Ism va familiya" aria-label="Ism" defaultValue={item?.full_name} required />
      <input name="phone" type="tel" placeholder="+998901234567" aria-label="Telefon" defaultValue={item?.phone} required />
      <input name="notes" placeholder="Izoh" aria-label="Izoh" defaultValue={item?.notes ?? ""} />
      <Submit>{item ? "O‘zgarishni saqlash" : "Mijoz qo‘shish"}</Submit>
    </form>
    <form className="flex gap-2"><input name="q" placeholder="Ism yoki telefon bo‘yicha qidirish" aria-label="Qidirish" defaultValue={q} /><Submit className="!w-auto">Qidirish</Submit></form>
    {!data.length && <p>{term ? "Hech kim topilmadi." : "Hali mijoz yo‘q."}</p>}
    <ul className="divide-y divide-slate-200">{data.map((c) => <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
      <span className="flex-1">{c.full_name}, {c.phone}</span>
      <Link href={`${url(n)}&edit=${c.id}`}>Tahrirlash</Link>
      <details><summary>O‘chirish</summary><form action={remove.bind(null, "customers", c.id)}><Submit>Ha, o‘chirilsin</Submit></form></details>
    </li>)}</ul>
    <p className="flex gap-4">{n > 1 && <Link href={url(n - 1)}>Oldingi</Link>}{n * SIZE < (count ?? 0) && <Link href={url(n + 1)}>Keyingi</Link>}</p>
  </Shell>;
}
