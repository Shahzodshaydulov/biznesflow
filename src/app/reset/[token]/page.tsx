import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { Submit } from "@/lib/submit";
import { T, Input } from "@/i18n/client";

export const metadata = { robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ xabar?: string }> }) {
  const { token } = await params;
  const { xabar } = await searchParams;
  async function save(f: FormData) {
    "use server";
    const password = String(f.get("password"));
    const back = (m: string): never => redirect(`/reset/${encodeURIComponent(token)}?xabar=${encodeURIComponent(m)}`);
    if (password.length < 8 || password.length > 72) return back("Parol kamida 8 belgi bo‘lsin.");
    const { data, error } = await (await db()).rpc("reset_password", { p_token: token, p_password: password });
    if (error || !data) return back("Havola eskirgan. Botda /parol orqali yangisini oling.");
    redirect(`/login?xabar=${encodeURIComponent("Parol o‘zgartirildi. Endi kiring.")}`);
  }
  return <main><h1><T>Yangi parol</T></h1>{xabar && <p role="alert"><T>{xabar}</T></p>}
    <form action={save} className="space-y-3"><Input name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" placeholder="Yangi parol" aria-label="Yangi parol" required /><Submit><T>Saqlash</T></Submit></form></main>;
}
