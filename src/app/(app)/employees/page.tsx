import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { T, Input, Select, Option } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { addEmployee, setActive } from "@/app/schedule";

const roles: Record<string, string> = { owner: "Egasi", manager: "Menejer", receptionist: "Administrator", employee: "Xodim" };
async function invite(id: string) {
  "use server";
  const { supabase } = await current();
  const { data, error } = await supabase.rpc("create_invite", { p_member: id });
  redirect(error ? `/employees?xabar=${encodeURIComponent("Taklif yaratilmadi. Buni faqat biznes egasi qila oladi.")}` : `/employees?link=${data}`);
}

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string; link?: string }> }) {
  const { xabar, link } = await searchParams;
  const h = await headers();
  const invitation = link && /^[0-9a-f-]{36}$/.test(link) ? `https://${h.get("host")}/join/${link}` : null;
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("organization_members").select("id,full_name,role,active,user_id").eq("organization_id", org).order("created_at");
  if (error) throw new Error("Xodimlarni yuklab bo‘lmadi");
  return <Shell title="Xodimlar" msg={xabar}>
    {invitation && <p className="break-all rounded-xl border border-emerald-200 bg-emerald-50 p-4"><T>Havolani xodimga yuboring (3 kun amal qiladi):</T><br /><b className="select-all">{invitation}</b></p>}
    <details className="add"><summary>+ <T>Xodim qo‘shish</T></summary>
    <form action={addEmployee} className="space-y-2">
      <Input name="full_name" placeholder="Xodimning ismi" aria-label="Ism" required />
      <Select name="role" aria-label="Lavozim" defaultValue="employee">
        <Option value="employee">Xodim</Option><Option value="receptionist">Administrator</Option><Option value="manager">Menejer</Option>
      </Select>
      <Submit><T>Xodim qo‘shish</T></Submit>
    </form></details>
    <ul className="divide-y divide-slate-200">{data.map((m) => <li key={m.id} className="flex items-center gap-3 py-3">
      <span className="flex-1">{m.full_name}, <T>{roles[m.role]}</T> <span className={`ml-2 rounded-full px-3 py-0.5 text-sm ${m.active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{m.active ? "Faol" : "Nofaol"}</span></span>
      {m.role !== "owner" && <span className={`rounded-full px-3 py-0.5 text-sm ${m.user_id ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}><T>{m.user_id ? "✓ Saytga qo‘shilgan" : "Hali qo‘shilmagan"}</T></span>}
      {m.role !== "owner" && m.active && !m.user_id && <form action={invite.bind(null, m.id)}><Submit><T>Taklif havolasi</T></Submit></form>}
      {m.role !== "owner" && <form action={setActive.bind(null, m.id, !m.active)}><Submit>{m.active ? "Nofaol qilish" : "Faollashtirish"}</Submit></form>}
    </li>)}</ul>
  </Shell>;
}
