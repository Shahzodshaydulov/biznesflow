import { T, Input, Select, Option } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { addEmployee, setActive } from "@/app/schedule";

const roles: Record<string, string> = { owner: "Egasi", manager: "Menejer", receptionist: "Administrator", employee: "Xodim" };
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("organization_members").select("id,full_name,role,active").eq("organization_id", org).order("created_at");
  if (error) throw new Error("Xodimlarni yuklab bo‘lmadi");
  return <Shell title="Xodimlar" msg={xabar}>
    <form action={addEmployee} className="space-y-2">
      <Input name="full_name" placeholder="Xodimning ismi" aria-label="Ism" required />
      <Select name="role" aria-label="Lavozim" defaultValue="employee">
        <Option value="employee">Xodim</Option><Option value="receptionist">Administrator</Option><Option value="manager">Menejer</Option>
      </Select>
      <Submit><T>Xodim qo‘shish</T></Submit>
    </form>
    <ul className="divide-y divide-slate-200">{data.map((m) => <li key={m.id} className="flex items-center gap-3 py-3">
      <span className="flex-1">{m.full_name}, <T>{roles[m.role]}</T> <span className={`ml-2 rounded-full px-3 py-0.5 text-sm ${m.active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{m.active ? "Faol" : "Nofaol"}</span></span>
      {m.role !== "owner" && <form action={setActive.bind(null, m.id, !m.active)}><Submit>{m.active ? "Nofaol qilish" : "Faollashtirish"}</Submit></form>}
    </li>)}</ul>
  </Shell>;
}
