import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { done } from "@/lib/util";

async function save(f: FormData) {
  "use server";
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("business_settings").update({ loyalty_visits: Number(f.get("visits")), loyalty_percent: Number(f.get("percent")) }).eq("organization_id", org).select("id");
  done("/loyalty", error || !data?.length);
}
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("business_settings").select("loyalty_visits,loyalty_percent").eq("organization_id", org).single();
  if (error) throw new Error("Sozlamani yuklab bo‘lmadi");
  return <Shell title="Sodiqlik chegirmasi" msg={xabar}>
    <p><T>Belgilangan sondagi bajarilgan tashrifdan keyin mijozning yangi yozuvlariga chegirma avtomatik qo‘llanadi. 0% chegirmani o‘chiradi.</T></p>
    <form action={save} className="space-y-2">
      <label><T>Tashriflar soni</T><Input name="visits" type="number" min="1" defaultValue={data.loyalty_visits} required /></label>
      <label><T>Chegirma, %</T><Input name="percent" type="number" min="0" max="90" defaultValue={data.loyalty_percent} required /></label>
      <Submit className="self-end"><T>Saqlash</T></Submit></form>
  </Shell>;
}
