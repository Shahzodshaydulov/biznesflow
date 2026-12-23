import { Submit } from "@/lib/submit";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { addEmployee, setActive } from "../schedule";

const roles: Record<string, string> = { owner: "Egasi", manager: "Menejer", receptionist: "Administrator", employee: "Xodim" };
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("organization_members").select("id,full_name,role,active").eq("organization_id", org).order("created_at");
  if (error) throw new Error("Xodimlarni yuklab bo‘lmadi");
  return <Shell title="Xodimlar" msg={xabar}>
    <form action={addEmployee} className="space-y-2">
      <input name="full_name" placeholder="Xodimning ismi" aria-label="Ism" required />
      <select name="role" aria-label="Lavozim" defaultValue="employee">
        <option value="employee">Xodim</option><option value="receptionist">Administrator</option><option value="manager">Menejer</option>
      </select>
      <Submit>Xodim qo‘shish</Submit>
    </form>
    <ul className="divide-y divide-slate-200">{data.map((m) => <li key={m.id} className="flex items-center gap-3 py-3">
      <span className="flex-1">{m.full_name}, {roles[m.role]} <span className={`ml-2 rounded-full px-3 py-0.5 text-sm ${m.active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{m.active ? "Faol" : "Nofaol"}</span></span>
      {m.role !== "owner" && <form action={setActive.bind(null, m.id, !m.active)}><Submit>{m.active ? "Nofaol qilish" : "Faollashtirish"}</Submit></form>}
    </li>)}</ul>
  </Shell>;
}
