"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/supabase";
import { readProfile } from "@/lib/read-profile";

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
  const v = z.object({ name: z.string().trim().min(2), owner: z.string().trim().min(2) }).safeParse(Object.fromEntries(f));
  const profile = readProfile(f);
  if (!v.success || !profile) return fail("/onboarding", "Nom, hudud va kamida bitta xizmat turini kiriting.");
  // Sahifa manzili avtomatik: nomdan + tasodifiy qo‘shimcha
  const base = v.data.name.toLowerCase().replace(/[‘’ʻʼ'`]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "biznes";
  const supabase = await db();
  const { data: id, error } = await supabase.rpc("create_organization", { p_name: v.data.name, p_slug: `${base}-${crypto.randomUUID().slice(0, 5)}`, p_owner: v.data.owner });
  if (error) return fail("/onboarding", "Biznes yaratilmadi.");
  await supabase.from("organizations").update(profile).eq("id", id);
  redirect("/dashboard");
}

export async function logout() {
  await (await db()).auth.signOut();
  redirect("/login");
}
