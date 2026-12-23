"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { current } from "@/lib/org";

const schemas = {
  services: z.object({ name: z.string().trim().min(2), price_uzs: z.coerce.number().int().min(0), duration_min: z.coerce.number().int().min(5).max(1440) }),
  customers: z.object({ full_name: z.string().trim().min(2), phone: z.string().transform((s) => s.replace(/[^\d+]/g, "")).pipe(z.string().regex(/^\+998\d{9}$/)), notes: z.string().max(1000) }),
};
type Table = keyof typeof schemas;
const back = (t: Table, m: string): never => redirect(`/${t}?xabar=${encodeURIComponent(m)}`);

export async function save(table: Table, id: string | null, f: FormData) {
  if (!(table in schemas)) throw new Error("Noto‘g‘ri so‘rov");
  const v = schemas[table].safeParse(Object.fromEntries(f));
  if (!v.success) return back(table, table === "customers" ? "Ism va telefonni +998901234567 ko‘rinishida kiriting." : "Nom, narx va davomiylikni to‘g‘ri kiriting.");
  const { supabase, org } = await current();
  const q = id ? supabase.from(table).update(v.data).eq("id", id).eq("organization_id", org)
    : supabase.from(table).insert({ ...v.data, organization_id: org });
  const { data, error } = await q.select("id");
  if (error?.code === "23505") return back(table, "Bu telefon raqamli mijoz allaqachon bor.");
  back(table, error || !data?.length ? "Saqlab bo‘lmadi." : "Saqlandi.");
}

export async function remove(table: Table, id: string) {
  if (!(table in schemas)) throw new Error("Noto‘g‘ri so‘rov");
  const { supabase, org } = await current();
  const { data, error } = await supabase.from(table).delete().eq("id", id).eq("organization_id", org).select("id");
  back(table, error || !data?.length ? "O‘chirib bo‘lmadi. Unga bog‘langan yozuvlar bo‘lishi mumkin." : "O‘chirildi.");
}
