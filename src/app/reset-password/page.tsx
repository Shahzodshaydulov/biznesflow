import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { Submit } from "@/lib/submit";
import { T, Input } from "@/i18n/client";

async function save(f: FormData) {
  "use server";
  const password = String(f.get("password"));
  const { error } = password.length >= 8 ? await (await db()).auth.updateUser({ password }) : { error: true };
  redirect(error ? `/reset-password?xabar=${encodeURIComponent("Parol saqlanmadi. Kamida 8 belgili yangi parol kiriting.")}` : "/dashboard");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1><T>Yangi parol</T></h1>{xabar && <p role="alert"><T>{xabar}</T></p>}
    <form action={save} className="space-y-3"><Input name="password" type="password" minLength={8} placeholder="Yangi parol" aria-label="Yangi parol" required /><Submit><T>Saqlash</T></Submit></form></main>;
}
