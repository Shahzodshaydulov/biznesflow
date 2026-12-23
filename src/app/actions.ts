"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/supabase";

const creds = z.object({ email: z.email(), password: z.string().min(8) });
const fail = (path: string, msg: string): never => redirect(`${path}?xabar=${encodeURIComponent(msg)}`);

export async function register(f: FormData) {
  const v = creds.extend({ name: z.string().trim().min(2) }).safeParse(Object.fromEntries(f));
  if (!v.success) return fail("/register", "Ism, email va kamida 8 belgili parol kiriting.");
  const origin = (await headers()).get("origin");
  const { data, error } = await (await db()).auth.signUp({
    email: v.data.email, password: v.data.password,
    options: { data: { full_name: v.data.name }, emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return fail("/register", "Ro‘yxatdan o‘tib bo‘lmadi. Keyinroq qayta urinib ko‘ring.");
  if (data.session) redirect("/onboarding");
  fail("/login", "Emailingizga yuborilgan havolani oching.");
}

export async function login(f: FormData) {
  const v = creds.safeParse(Object.fromEntries(f));
  if (!v.success) return fail("/login", "Email yoki parol noto‘g‘ri.");
  const { error } = await (await db()).auth.signInWithPassword(v.data);
  if (error) return fail("/login", "Kirib bo‘lmadi. Email, parol va email tasdig‘ini tekshiring.");
  redirect("/dashboard");
}

export async function createOrg(f: FormData) {
  const v = z.object({ name: z.string().trim().min(2), slug: z.string().regex(/^[a-z0-9-]{3,50}$/), owner: z.string().trim().min(2) })
    .safeParse(Object.fromEntries(f));
  if (!v.success) return fail("/onboarding", "Manzil faqat kichik lotin harflari, raqam va chiziqchadan iborat bo‘lsin.");
  const { error } = await (await db()).rpc("create_organization", { p_name: v.data.name, p_slug: v.data.slug, p_owner: v.data.owner });
  if (error) return fail("/onboarding", error.code === "23505" ? "Bu manzil band." : "Biznes yaratilmadi.");
  redirect("/dashboard");
}

export async function logout() {
  await (await db()).auth.signOut();
  redirect("/login");
}
