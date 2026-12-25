import { Consent } from "@/lib/consent";
import { T, Input, Select, Option } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/supabase";

type Biz = { name: string; services: { id: string; name: string; price: number }[]; staff: { id: string; name: string }[] };
export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const q = await searchParams;
  const supabase = await db();
  const { data, error } = await supabase.rpc("public_business", { p_slug: slug });
  if (error) throw new Error("Sahifani yuklab bo‘lmadi");
  if (!data) notFound();
  const biz = data as Biz;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
  const args = q.service && q.date ? { p_slug: slug, p_service: q.service, p_employee: q.employee || null, p_date: q.date } : null;
  const slots = args ? await supabase.rpc("public_slots", args) : null;

  async function book(f: FormData) {
    "use server";
    const { error } = await (await db()).rpc("public_book", { ...args!, p_time: String(f.get("time")),
      p_name: String(f.get("name")), p_phone: String(f.get("phone")).replace(/[^\d+]/g, "") });
    const message = !error ? "Yozildingiz. Biznes siz bilan bog‘lanishi mumkin." : error.code === "P0001" ? error.message : "Yozib bo‘lmadi. Qayta urinib ko‘ring.";
    redirect(`/book/${encodeURIComponent(slug)}?xabar=${encodeURIComponent(message)}`);
  }

  return <main><h1>{biz.name}</h1>{q.xabar && <p role="status"><T>{q.xabar}</T></p>}
    <form className="space-y-3">
      <Select name="service" aria-label="Xizmat" required defaultValue={q.service ?? ""}><Option value="" disabled>Xizmatni tanlang</Option>
        {biz.services.map((s) => <Option key={s.id} value={s.id}>{s.name}, {s.price.toLocaleString("ru-RU")} so‘m</Option>)}</Select>
      <Select name="employee" aria-label="Usta" defaultValue={q.employee ?? ""}><Option value="">Istalgan bo‘sh usta</Option>
        {biz.staff.map((s) => <Option key={s.id} value={s.id}>{s.name}</Option>)}</Select>
      <Input name="date" type="date" aria-label="Sana" min={today} defaultValue={q.date} required />
      <Submit><T>Bo‘sh vaqtlarni ko‘rish</T></Submit>
    </form>
    {slots && (!slots.data?.length ? <p><T>Bu kunda bo‘sh vaqt yo‘q. Boshqa kunni tanlang.</T></p> :
      <form action={book} className="space-y-3">
        <Select name="time" aria-label="Vaqt" required>{(slots.data as string[]).map((t) => <Option key={t}>{t}</Option>)}</Select>
        <Input name="name" placeholder="Ismingiz" aria-label="Ismingiz" required />
        <Input name="phone" type="tel" placeholder="+998901234567" aria-label="Telefon" required />
        <Consent /><Submit><T>Yozilishni tasdiqlash</T></Submit>
      </form>)}
  </main>;
}
