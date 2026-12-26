import { cookies } from "next/headers";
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
  async function remember(f: FormData) {
    "use server";
    // Ro‘yxatdan o‘tgach yoki kirgach shu taklifga qaytamiz (biznes yaratishga emas)
    if (/^[0-9a-f-]{36}$/.test(token)) (await cookies()).set("invite", token, { maxAge: 3600, httpOnly: true, secure: true, sameSite: "lax", path: "/" });
    redirect(f.get("to") === "login" ? "/login" : "/register");
  }
  return <main><h1><T>Jamoaga qo‘shilish</T></h1>{xabar && <p role="alert"><T>{xabar}</T></p>}
    {data?.claims ? <form action={accept}><Submit><T>Taklifni qabul qilish</T></Submit></form> : <>
      <p><T>Davom etish uchun ro‘yxatdan o‘ting yoki kiring. Biznes yaratish shart emas.</T></p>
      <form action={remember} className="space-y-3"><input type="hidden" name="to" value="register" /><Submit><T>Ro‘yxatdan o‘tish</T></Submit></form>
      <form action={remember} className="space-y-3"><input type="hidden" name="to" value="login" /><Submit><T>Kirish</T></Submit></form></>}
  </main>;
}
