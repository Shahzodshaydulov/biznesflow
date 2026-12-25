import { T, Input, Select, Option } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import Link from "next/link";
import { book, setStatus, payNow, move } from "@/app/schedule";

const names = { pending: "Kutilmoqda", confirmed: "Tasdiqlangan", completed: "Bajarilgan", cancelled: "Bekor qilingan", no_show: "Kelmadi" };
const next = { pending: [["confirmed", "Tasdiqlash"], ["cancelled", "Bekor qilish"]], confirmed: [["completed", "Bajarildi"], ["no_show", "Kelmadi"], ["cancelled", "Bekor qilish"]], completed: [], cancelled: [], no_show: [] } as const;
const colors = { pending: "bg-amber-100 text-amber-800", confirmed: "bg-indigo-100 text-indigo-800", completed: "bg-emerald-100 text-emerald-800", cancelled: "bg-red-100 text-red-800", no_show: "bg-slate-200 text-slate-700" };
const clock = (s: string) => new Date(s).toLocaleTimeString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" });

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string; date?: string; pay?: string }> }) {
  const p = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const date = /^\d{4}-\d\d-\d\d$/.test(p.date ?? "") ? p.date! : today;
  const start = new Date(`${date}T00:00:00+05:00`);
  const { supabase, org } = await current();
  const [list, customers, staff, services] = await Promise.all([
    supabase.from("appointments").select("id,starts_at,ends_at,status,price_uzs,payments(amount_uzs),customers(full_name),organization_members(full_name)").eq("organization_id", org)
      .gte("starts_at", new Date(start.getTime() - (p.date ? 0 : 7 * 86400000)).toISOString()).lt("starts_at", new Date(start.getTime() + (p.date ? 1 : 90) * 86400000).toISOString())
      .in("status", p.date ? Object.keys(names) : ["pending", "confirmed"]).order("starts_at").limit(200),
    supabase.from("customers").select("id,name:full_name").eq("organization_id", org).order("full_name").limit(1000),
    supabase.from("organization_members").select("id,name:full_name").eq("organization_id", org).eq("active", true),
    supabase.from("services").select("id,name").eq("organization_id", org).eq("active", true),
  ]);
  if (list.error || customers.error || staff.error || services.error) throw new Error("Yozuvlarni yuklab bo‘lmadi");
  const left = (a: { price_uzs: number; payments: { amount_uzs: number }[] }) => a.price_uzs - a.payments.reduce((sum, x) => sum + x.amount_uzs, 0);
  const due = p.pay ? (await supabase.from("appointments").select("id,price_uzs,payments(amount_uzs),customers(full_name)").eq("organization_id", org).eq("id", p.pay).eq("status", "completed").maybeSingle()).data : null;
  const pick = (name: string, label: string, rows: { id: string; name: string }[]) =>
    <Select name={name} aria-label={label} required defaultValue=""><Option value="" disabled>{label}</Option>{rows.map((r) => <Option key={r.id} value={r.id}>{r.name}</Option>)}</Select>;
  return <Shell title="Yozuvlar" msg={p.xabar}>
    {due && left(due) > 0 && <form action={payNow.bind(null, due.id, date)} className="space-y-2 !border-emerald-400">
      <p className="col-span-full font-semibold">{(due as unknown as { customers: { full_name: string } }).customers.full_name}: <T>to‘lovni kiriting</T></p>
      <Input name="amount_uzs" type="number" min="1" max={left(due)} defaultValue={left(due)} aria-label="Summa" required />
      <Select name="method" aria-label="To‘lov turi"><Option value="cash">Naqd</Option><Option value="card">Karta</Option><Option value="online">Onlayn</Option><Option value="other">Boshqa</Option></Select>
      <Submit><T>To‘lovni saqlash</T></Submit>
      <Link href={`/appointments?date=${date}`} className="self-center"><T>Keyinroq</T></Link>
    </form>}
    <details className="add"><summary>+ <T>Yangi yozuv</T></summary>
    <form action={book} className="space-y-2">
      {pick("customer", "Mijozni tanlang", customers.data)}{pick("service", "Xizmatni tanlang", services.data)}{pick("employee", "Xodimni tanlang", staff.data)}
      <Input name="date" type="date" aria-label="Sana" min={today} defaultValue={date} required />
      <Input name="time" type="time" aria-label="Vaqt" required />
      <Submit><T>Yozish</T></Submit>
    </form></details>
    <form className="flex gap-2"><Input name="date" type="date" aria-label="Kunni tanlash" defaultValue={date} /><Submit className="!w-auto"><T>Ko‘rsatish</T></Submit></form>
    <h2><T>{p.date ? "Tanlangan kun" : "Kelayotgan yozuvlar"}</T></h2>
    {!list.data.length && <p><T>Yozuv yo‘q.</T></p>}
    <ul className="divide-y divide-slate-200">{list.data.map((a) => {
      const row = a as unknown as { customers: { full_name: string }; organization_members: { full_name: string } };
      const status = a.status as keyof typeof names;
      return <li key={a.id} className="space-y-2 py-3">
        <p><b>{new Date(a.starts_at).toLocaleDateString("en-GB", { timeZone: "Asia/Tashkent" })}</b> {clock(a.starts_at)}–{clock(a.ends_at)}, {row.customers?.full_name ?? "—"}, <T>usta:</T> {row.organization_members.full_name} <span className={`ml-2 inline-block rounded-full px-3 py-0.5 text-sm font-medium ${colors[status]}`}><T>{names[status]}</T></span></p>
        {status === "completed" && left(a) > 0 && <p><Link href={`/appointments?date=${date}&pay=${a.id}`}><T>To‘lovni kiritish</T></Link></p>}
        {(status === "pending" || status === "confirmed") && <details><summary className="!text-indigo-700"><T>Vaqtini ko‘chirish</T></summary>
          <form action={move.bind(null, a.id)} className="space-y-2"><Input name="date" type="date" min={today} aria-label="Sana" required /><Input name="time" type="time" aria-label="Vaqt" required /><Submit><T>Saqlash</T></Submit></form></details>}
        <div className="flex gap-2">{next[status].map(([to, label]) => <form key={to} action={setStatus.bind(null, a.id, new Date(a.starts_at).toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" }), to)}><Submit className={to === "cancelled" || to === "no_show" ? "!bg-red-600" : to === "completed" ? "!bg-emerald-600" : ""}><T>{label}</T></Submit></form>)}</div>
      </li>;
    })}</ul>
  </Shell>;
}
