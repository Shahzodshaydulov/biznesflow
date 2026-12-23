import { Submit } from "@/lib/submit";
import Link from "next/link";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { save, remove } from "../crud";

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string; edit?: string }> }) {
  const { xabar, edit } = await searchParams;
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("services").select("id,name,price_uzs,duration_min").eq("organization_id", org).order("name");
  if (error) throw new Error("Xizmatlarni yuklab bo‘lmadi");
  const item = data.find((s) => s.id === edit);
  return <Shell title="Xizmatlar" msg={xabar}>
    <form key={item?.id ?? "new"} action={save.bind(null, "services", item?.id ?? null)} className="space-y-2">
      <input name="name" placeholder="Xizmat nomi" aria-label="Xizmat nomi" defaultValue={item?.name} required />
      <input name="price_uzs" type="number" min="0" placeholder="Narxi (so‘m)" aria-label="Narxi" defaultValue={item?.price_uzs} required />
      <input name="duration_min" type="number" min="5" placeholder="Davomiyligi (daqiqa)" aria-label="Davomiyligi" defaultValue={item?.duration_min} required />
      <Submit>{item ? "O‘zgarishni saqlash" : "Xizmat qo‘shish"}</Submit>
    </form>
    {!data.length && <p>Hali xizmat yo‘q. Birinchisini yuqorida qo‘shing.</p>}
    <ul className="divide-y divide-slate-200">{data.map((s) => <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
      <span className="flex-1">{s.name}, {s.duration_min} daqiqa, {Number(s.price_uzs).toLocaleString("ru-RU")} so‘m</span>
      <Link href={`/services?edit=${s.id}`}>Tahrirlash</Link>
      <details><summary>O‘chirish</summary><form action={remove.bind(null, "services", s.id)}><Submit>Ha, o‘chirilsin</Submit></form></details>
    </li>)}</ul>
  </Shell>;
}
