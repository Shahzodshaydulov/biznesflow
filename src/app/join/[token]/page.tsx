import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { Submit } from "@/lib/submit";
import { T } from "@/i18n/client";

export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ xabar?: string }> }) {
  const { token } = await params;
  const { xabar } = await searchParams;
  const { data } = await (await db()).auth.getClaims();
  async function accept() {
    "use server";
    const { error } = await (await db()).rpc("accept_invite", { p_token: token });
    if (error) redirect(`/join/${encodeURIComponent(token)}?xabar=${encodeURIComponent(error.code === "P0001" ? error.message : "Taklif eskirgan yoki ishlatilgan")}`);
    redirect("/appointments");
  }
  return <main><h1><T>Jamoaga qo‘shilish</T></h1>{xabar && <p role="alert"><T>{xabar}</T></p>}
    {data?.claims ? <form action={accept}><Submit><T>Taklifni qabul qilish</T></Submit></form> : <>
      <p><T>Avval ro‘yxatdan o‘ting yoki kiring, keyin shu havolani qayta oching. Biznes yaratish shart emas.</T></p>
      <p><Link href="/register"><T>Ro‘yxatdan o‘tish</T></Link></p><p><Link href="/login"><T>Kirish</T></Link></p></>}
  </main>;
}
