"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/supabase";
import { uzPhone, loginEmail } from "@/lib/phone";
import { readProfile } from "@/lib/read-profile";

const fail = (path: string, msg: string): never => redirect(`${path}?xabar=${encodeURIComponent(msg)}`);

async function resumeInvite() {
  const store = await cookies();
  const token = store.get("invite")?.value;
  if (token && /^[0-9a-f-]{36}$/.test(token)) { store.delete("invite"); redirect(`/join/${token}`); }
}

export async function register(f: FormData) {
  const name = String(f.get("name") ?? "").trim(), password = String(f.get("password") ?? "");
  const email = loginEmail(String(f.get("login") ?? "")), phone = uzPhone(String(f.get("phone") ?? ""));
  if (name.length < 2 || password.length < 8) return fail("/register", "Ism va kamida 8 belgili parol kiriting.");
  if (!email || String(f.get("login")).includes("@")) return fail("/register", "Login 3–20 belgi: lotin harflari, raqam yoki pastki chiziq.");
  if (!phone) return fail("/register", "Telefon raqamning 9 ta raqamini kiriting.");
  const { data, error } = await (await db()).auth.signUp({ email, password, options: { data: { full_name: name, phone } } });
  if (error) return fail("/register", error.code === "user_already_exists" ? "Bu login band. Boshqasini tanlang." : "Ro‘yxatdan o‘tib bo‘lmadi. Keyinroq qayta urinib ko‘ring.");
  if (!data.session) return fail("/register", "Ro‘yxatdan o‘tib bo‘lmadi. Keyinroq qayta urinib ko‘ring.");
  await resumeInvite();
  redirect("/onboarding");
}

export async function login(f: FormData) {
  const email = loginEmail(String(f.get("login") ?? "")), password = String(f.get("password") ?? "");
  const { error } = email && password ? await (await db()).auth.signInWithPassword({ email, password }) : { error: true };
  if (error) return fail("/login", "Login yoki parol noto‘g‘ri.");
  await resumeInvite();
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
