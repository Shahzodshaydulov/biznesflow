import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/supabase";
import { Submit } from "@/lib/submit";
import { T, Input } from "@/i18n/client";

async function send(f: FormData) {
  "use server";
  const origin = (await headers()).get("origin");
  const { error } = await (await db()).auth.resetPasswordForEmail(String(f.get("email")), { redirectTo: `${origin}/auth/recovery` });
  redirect(`/forgot-password?xabar=${encodeURIComponent(error ? "Xat yuborilmadi. Birozdan keyin urinib ko‘ring." : "Akkaunt mavjud bo‘lsa, emailga havola yuborildi.")}`);
}
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1><T>Parolni tiklash</T></h1>{xabar && <p role="status"><T>{xabar}</T></p>}
    <form action={send} className="space-y-3"><Input name="email" type="email" placeholder="Email" aria-label="Email" required /><Submit><T>Havola yuborish</T></Submit></form>
    <p><T>Havolani shu brauzerda oching.</T></p><Link href="/login"><T>Kirish</T></Link></main>;
}
