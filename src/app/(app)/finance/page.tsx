import { T, Input, Select, Option } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { redirect } from "next/navigation";
import { z } from "zod";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";

const done = (m: string): never => redirect(`/finance?xabar=${encodeURIComponent(m)}`);
const amount = z.coerce.number().int().positive();

async function pay(f: FormData) {
  "use server";
  const v = z.object({ appointment_id: z.guid(), amount_uzs: amount, method: z.enum(["cash", "card", "online", "other"]) }).safeParse(Object.fromEntries(f));
  if (!v.success) return done("Yozuv, summa va to‘lov turini kiriting.");
  const { supabase, org } = await current();
  const { error } = await supabase.from("payments").insert({ ...v.data, organization_id: org });
  done(!error ? "To‘lov saqlandi." : error.code === "P0001" ? error.message : "Saqlab bo‘lmadi.");
}
async function spend(f: FormData) {
  "use server";
  const v = z.object({ title: z.string().trim().min(2), amount_uzs: amount }).safeParse(Object.fromEntries(f));
  if (!v.success) return done("Xarajat nomi va summasini kiriting.");
  const { supabase, org } = await current();
  const spent_on = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const { error } = await supabase.from("expenses").insert({ ...v.data, spent_on, organization_id: org });
  done(error ? "Saqlab bo‘lmadi. Xarajatni faqat egasi yoki menejer qo‘shadi." : "Xarajat saqlandi.");
}

async function voidPayment(id: string) {
  "use server";
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("payments").delete().eq("id", id).eq("organization_id", org).select("id");
  done(error || !data?.length ? "O‘chirib bo‘lmadi. Buni faqat biznes egasi qila oladi." : "To‘lov o‘chirildi.");
}

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  const { supabase, org } = await current();
  const [appts, payments, expenses] = await Promise.all([
    supabase.from("appointments").select("id,starts_at,price_uzs,customers(full_name),payments(amount_uzs)").eq("organization_id", org)
      .in("status", ["pending", "confirmed", "completed"]).order("starts_at", { ascending: false }).limit(200),
    supabase.from("payments").select("id,amount_uzs,paid_at").eq("organization_id", org).order("paid_at", { ascending: false }).limit(20),
    supabase.from("expenses").select("id,title,amount_uzs,spent_on").eq("organization_id", org).order("created_at", { ascending: false }).limit(20),
  ]);
  if (appts.error || payments.error || expenses.error) throw new Error("Moliya ma’lumotlarini yuklab bo‘lmadi");
  const money = (n: number) => `${Number(n).toLocaleString("ru-RU")} so‘m`;
  const day = (s: string) => new Date(s).toLocaleDateString("en-GB", { timeZone: "Asia/Tashkent" });
  const debts = appts.data.map((a) => ({ id: a.id, date: day(a.starts_at),
    name: (a as unknown as { customers: { full_name: string } }).customers.full_name,
    left: a.price_uzs - a.payments.reduce((s, p) => s + p.amount_uzs, 0) })).filter((a) => a.left > 0);
  return <Shell title="Moliya" msg={xabar}>
    <h2 className="font-semibold"><T>To‘lov qabul qilish</T></h2>
    <form action={pay} className="space-y-2">
      <Select name="appointment_id" aria-label="Yozuv" required defaultValue=""><Option value="" disabled>Yozuvni tanlang</Option>
        {debts.map((a) => <Option key={a.id} value={a.id}>{a.name}, {a.date}, <T>qoldiq</T> <T>{money(a.left)}</T></Option>)}</Select>
      <Input name="amount_uzs" type="number" min="1" placeholder="Summa (so‘m)" aria-label="Summa" required />
      <Select name="method" aria-label="To‘lov turi"><Option value="cash">Naqd</Option><Option value="card">Karta</Option><Option value="online">Onlayn</Option><Option value="other">Boshqa</Option></Select>
      <Submit><T>To‘lovni saqlash</T></Submit>
    </form>
    <h2 className="font-semibold"><T>Xarajat qo‘shish</T></h2>
    <form action={spend} className="space-y-2">
      <Input name="title" placeholder="Nima uchun" aria-label="Xarajat nomi" required />
      <Input name="amount_uzs" type="number" min="1" placeholder="Summa (so‘m)" aria-label="Summa" required />
      <Submit><T>Xarajatni saqlash</T></Submit>
    </form>
    <p><a href="/finance/export"><T>To‘lovlarni CSV faylga yuklab olish</T></a></p>
    <h2 className="font-semibold"><T>Oxirgi to‘lovlar</T></h2>
    {payments.data.length ? <ul>{payments.data.map((p) => <li key={p.id}>{day(p.paid_at)}: <b className="text-emerald-700">+<T>{money(p.amount_uzs)}</T></b> <details className="inline-block"><summary><T>Bekor qilish</T></summary><form action={voidPayment.bind(null, p.id)}><Submit><T>Ha, o‘chirilsin</T></Submit></form></details></li>)}</ul> : <p><T>Hali to‘lov yo‘q.</T></p>}
    <h2 className="font-semibold"><T>Oxirgi xarajatlar</T></h2>
    {expenses.data.length ? <ul>{expenses.data.map((e) => <li key={e.id}>{e.spent_on}: {e.title} <b className="text-red-700">−<T>{money(e.amount_uzs)}</T></b></li>)}</ul> : <p><T>Hali xarajat yo‘q.</T></p>}
  </Shell>;
}
