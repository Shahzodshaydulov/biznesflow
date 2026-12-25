import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import Link from "next/link";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { save, remove } from "@/app/crud";

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string; edit?: string }> }) {
  const { xabar, edit } = await searchParams;
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("services").select("id,name,price_uzs,duration_min").eq("organization_id", org).order("name");
  if (error) throw new Error("Xizmatlarni yuklab bo‘lmadi");
  const item = data.find((s) => s.id === edit);
  return <Shell title="Xizmatlar" msg={xabar}>
    <details className="add" key={item?.id ?? "new"} open={!!item}><summary>+ <T>Xizmat qo‘shish</T></summary>
    <form key={item?.id ?? "new"} action={save.bind(null, "services", item?.id ?? null)} className="space-y-2">
      <Input name="name" placeholder="Xizmat nomi" aria-label="Xizmat nomi" defaultValue={item?.name} required />
      <Input name="price_uzs" type="number" min="0" placeholder="Narxi (so‘m)" aria-label="Narxi" defaultValue={item?.price_uzs} required />
      <Input name="duration_min" type="number" min="5" placeholder="Davomiyligi (daqiqa)" aria-label="Davomiyligi" defaultValue={item?.duration_min} required />
      <Submit><T>{item ? "O‘zgarishni saqlash" : "Xizmat qo‘shish"}</T></Submit>
    </form></details>
    {!data.length && <p><T>Hali xizmat yo‘q. Birinchisini yuqorida qo‘shing.</T></p>}
    <ul className="divide-y divide-slate-200">{data.map((s) => <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
      <span className="flex-1">{s.name}, {s.duration_min} <T>daqiqa</T>, {Number(s.price_uzs).toLocaleString("ru-RU")} <T>so‘m</T></span>
      <Link href={`/services?edit=${s.id}`}><T>Tahrirlash</T></Link>
      <details><summary><T>O‘chirish</T></summary><form action={remove.bind(null, "services", s.id)}><Submit><T>Ha, o‘chirilsin</T></Submit></form></details>
    </li>)}</ul>
  </Shell>;
}
