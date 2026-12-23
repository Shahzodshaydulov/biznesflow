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
    <form action={add} className="space-y-2"><input name="name" placeholder="Filial nomi" aria-label="Filial nomi" required /><input name="address" placeholder="Manzil" aria-label="Manzil" /><Submit>Filial qo‘shish</Submit></form>
    <h2>Xodimni filialga biriktirish</h2>
    <form action={assign} className="space-y-2">
      <select name="member" aria-label="Xodim" required>{m.data.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select>
      <select name="branch" aria-label="Filial"><option value="">Filialsiz</option>{b.data.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <Submit>Biriktirish</Submit></form>
    {b.data.length ? <ul>{b.data.map((x) => <li key={x.id}><b>{x.name}</b> {x.address}<br />{m.data.filter((y) => y.branch_id === x.id).map((y) => y.full_name).join(", ") || "Xodim biriktirilmagan"}</li>)}</ul> : <p>Hali filial yo‘q.</p>}
  </Shell>;
}
