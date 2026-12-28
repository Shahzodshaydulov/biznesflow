import { TourButton } from "@/lib/tour";
import { logout } from "@/app/actions";
import { ProfileFields } from "@/lib/profile";
import { readProfile } from "@/lib/read-profile";
import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import Link from "next/link";
import { redirect } from "next/navigation";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";

const days = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
async function save(f: FormData) {
  "use server";
  const { supabase, org } = await current();
  const rows = days.flatMap((_, weekday) => {
    const opens = String(f.get(`o${weekday}`) ?? ""), closes = String(f.get(`c${weekday}`) ?? "");
    return opens && closes && closes > opens ? [{ organization_id: org, weekday, opens, closes }] : [];
  });
  if (!rows.length) redirect(`/settings?xabar=${encodeURIComponent("Kamida bitta ish kunini kiriting.")}`);
  const del = await supabase.from("working_hours").delete().eq("organization_id", org).is("member_id", null);
  const ins = del.error ? del : await supabase.from("working_hours").insert(rows);
  redirect(`/settings?xabar=${encodeURIComponent(ins.error ? "Saqlab bo‘lmadi." : "Saqlandi.")}`);
}

async function connect(f: FormData) {
  "use server";
  const { supabase, org } = await current();
  const { error } = await supabase.rpc("set_telegram", { p_org: org, p_chat: String(f.get("chat")).trim() });
  redirect(`/settings?xabar=${encodeURIComponent(error ? "Saqlab bo‘lmadi." : "Saqlandi.")}`);
}

async function saveProfile(f: FormData) {
  "use server";
  const { supabase, org } = await current();
  const profile = readProfile(f);
  const { data } = profile ? await supabase.from("organizations").update(profile).eq("id", org).select("id") : { data: null };
  redirect(`/settings?xabar=${encodeURIComponent(data?.length ? "Saqlandi." : "Saqlab bo‘lmadi.")}`);
}

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  const { supabase, org } = await current();
  const [biz, hours] = await Promise.all([
    supabase.from("organizations").select("slug,region,district,categories").eq("id", org).single(),
    supabase.from("working_hours").select("weekday,opens,closes").eq("organization_id", org).is("member_id", null),
  ]);
  if (biz.error || hours.error) throw new Error("Sozlamalarni yuklab bo‘lmadi");
  return <Shell title="Ish vaqti" msg={xabar}>
    <p><T>Mijozlar uchun sahifa: </T><Link href={`/book/${biz.data.slug}`}>/book/{biz.data.slug}</Link></p>
    <p><T>Dam olish kunining maydonlarini bo‘sh qoldiring.</T></p>
    <form action={save} className="hours space-y-2">{days.map((d, i) => {
      const h = hours.data.find((x) => x.weekday === i);
      return <div key={d} className="flex items-center gap-2"><span className="w-28 shrink-0"><T>{d}</T></span>
        <Input name={`o${i}`} type="time" aria-label={`${d}, ochilish`} defaultValue={h?.opens.slice(0, 5)} />
        <Input name={`c${i}`} type="time" aria-label={`${d}, yopilish`} defaultValue={h?.closes.slice(0, 5)} /></div>;
    })}<Submit><T>Saqlash</T></Submit></form>
    <h2><T>Hudud va xizmat turi</T></h2>
    <p><T>Mijozlar botda sizni shu ma’lumot bo‘yicha topadi.</T></p>
    <form action={saveProfile} className="space-y-2"><ProfileFields region={biz.data.region ?? ""} district={biz.data.district ?? ""} chosen={biz.data.categories} /><Submit><T>Saqlash</T></Submit></form>
    <p>Telegram: <a href={`https://t.me/biznesflowbot?start=${biz.data.slug}`}>t.me/biznesflowbot?start={biz.data.slug}</a></p>
    <h2><T>Telegram xabarlari</T></h2>
    <p><T>Botga /start yuboring, keyin @userinfobot bergan ID raqamingizni kiriting. Faqat biznes egasi ulay oladi.</T></p>
    <form action={connect} className="space-y-2"><Input name="chat" inputMode="numeric" placeholder="Telegram ID" aria-label="Telegram ID" required /><Submit><T>Ulash</T></Submit></form>
    <p className="flex gap-4"><a href="/backup"><T>Zaxira nusxani yuklab olish</T></a><a href="/privacy"><T>Maxfiylik siyosati</T></a></p>
    <TourButton />
    <form action={logout}><Submit className="!w-auto !bg-red-600"><T>Akkauntdan chiqish</T></Submit></form>
  </Shell>;
}
