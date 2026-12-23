import { T, Input, Select, Option } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { done } from "@/lib/util";

async function add(f: FormData) {
  "use server";
  const { supabase, org } = await current();
  const name = String(f.get("name")).trim();
  const { error } = name ? await supabase.from("branches").insert({ organization_id: org, name, address: String(f.get("address")) }) : { error: true };
  done("/branches", error);
}
async function assign(f: FormData) {
  "use server";
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("organization_members").update({ branch_id: String(f.get("branch")) || null })
    .eq("organization_id", org).eq("id", String(f.get("member"))).select("id");
  done("/branches", error || !data?.length);
}
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  const { supabase, org } = await current();
  const [b, m] = await Promise.all([
    supabase.from("branches").select("id,name,address").eq("organization_id", org).order("name"),
    supabase.from("organization_members").select("id,full_name,branch_id").eq("organization_id", org).eq("active", true).neq("role", "owner"),
  ]);
  if (b.error || m.error) throw new Error("Filiallarni yuklab bo‘lmadi");
  return <Shell title="Filiallar" msg={xabar}>
    <form action={add} className="space-y-2"><Input name="name" placeholder="Filial nomi" aria-label="Filial nomi" required /><Input name="address" placeholder="Manzil" aria-label="Manzil" /><Submit><T>Filial qo‘shish</T></Submit></form>
    <h2><T>Xodimni filialga biriktirish</T></h2>
    <form action={assign} className="space-y-2">
      <Select name="member" aria-label="Xodim" required>{m.data.map((x) => <Option key={x.id} value={x.id}>{x.full_name}</Option>)}</Select>
      <Select name="branch" aria-label="Filial"><Option value="">Filialsiz</Option>{b.data.map((x) => <Option key={x.id} value={x.id}>{x.name}</Option>)}</Select>
      <Submit><T>Biriktirish</T></Submit></form>
    {b.data.length ? <ul>{b.data.map((x) => <li key={x.id}><b>{x.name}</b> {x.address}<br />{m.data.filter((y) => y.branch_id === x.id).map((y) => y.full_name).join(", ") || <T>Xodim biriktirilmagan</T>}</li>)}</ul> : <p><T>Hali filial yo‘q.</T></p>}
  </Shell>;
}
