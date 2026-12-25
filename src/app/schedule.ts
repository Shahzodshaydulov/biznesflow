"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { current } from "@/lib/org";

const msg = (path: string, m: string): never => redirect(`${path}${path.includes("?") ? "&" : "?"}xabar=${encodeURIComponent(m)}`);

export async function addEmployee(f: FormData) {
  const v = z.object({ full_name: z.string().trim().min(2), role: z.enum(["manager", "receptionist", "employee"]) }).safeParse(Object.fromEntries(f));
  if (!v.success) return msg("/employees", "Ism va lavozimni kiriting.");
  const { supabase, org } = await current();
  const { error } = await supabase.from("organization_members").insert({ ...v.data, organization_id: org });
  msg("/employees", !error ? "Xodim qo‘shildi." : error.code === "P0001" ? error.message : "Qo‘shib bo‘lmadi. Buni faqat biznes egasi qila oladi.");
}

export async function setActive(id: string, active: boolean) {
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("organization_members").update({ active }).eq("id", id).eq("organization_id", org).select("id");
  msg("/employees", error?.code === "P0001" ? error.message : error || !data?.length ? "O‘zgartirib bo‘lmadi." : "Saqlandi.");
}

export async function book(f: FormData) {
  const v = z.object({ customer: z.guid(), employee: z.guid(), service: z.guid(), date: z.iso.date(), time: z.string().regex(/^\d\d:\d\d$/) }).safeParse(Object.fromEntries(f));
  if (!v.success) return msg("/appointments", "Barcha maydonlarni to‘ldiring.");
  const { supabase, org } = await current();
  const d = v.data;
  const { error } = await supabase.rpc("book_appointment", { p_org: org, p_customer: d.customer, p_employee: d.employee, p_service: d.service, p_start: `${d.date}T${d.time}:00+05:00` });
  msg(`/appointments?date=${d.date}`, !error ? "Yozuv yaratildi." : error.code === "23P01" ? "Bu xodim shu vaqtda band." : error.code === "P0001" ? error.message : "Yozib bo‘lmadi.");
}

const from = { confirmed: ["pending"], completed: ["confirmed"], no_show: ["confirmed"], cancelled: ["pending", "confirmed"] };
export async function setStatus(id: string, date: string, status: keyof typeof from) {
  if (!(status in from) || !z.iso.date().safeParse(date).success) throw new Error("Noto‘g‘ri so‘rov");
  const { supabase, org } = await current();
  const { data, error } = await supabase.from("appointments").update({ status }).eq("id", id).eq("organization_id", org).in("status", from[status]).select("id");
  const ok = !error && !!data?.length;
  msg(`/appointments?date=${date}${ok && status === "completed" ? `&pay=${id}` : ""}`, ok ? "Saqlandi." : "O‘zgartirib bo‘lmadi.");
}

export async function payNow(id: string, date: string, f: FormData) {
  const v = z.object({ amount_uzs: z.coerce.number().int().positive(), method: z.enum(["cash", "card", "online", "other"]) }).safeParse(Object.fromEntries(f));
  if (!z.guid().safeParse(id).success || !z.iso.date().safeParse(date).success) throw new Error("Noto‘g‘ri so‘rov");
  if (!v.success) return msg(`/appointments?date=${date}&pay=${id}`, "Summani to‘g‘ri kiriting.");
  const { supabase, org } = await current();
  const { error } = await supabase.from("payments").insert({ ...v.data, appointment_id: id, organization_id: org });
  msg(`/appointments?date=${date}`, !error ? "To‘lov saqlandi." : error.code === "P0001" ? error.message : "Saqlab bo‘lmadi.");
}

export async function move(id: string, f: FormData) {
  const v = z.object({ date: z.iso.date(), time: z.string().regex(/^\d\d:\d\d$/) }).safeParse(Object.fromEntries(f));
  if (!v.success || !z.guid().safeParse(id).success) return msg("/appointments", "Sana va vaqtni kiriting.");
  const start = new Date(`${v.data.date}T${v.data.time}:00+05:00`);
  if (start.getTime() < Date.now()) return msg("/appointments", "O‘tgan vaqtga yozib bo‘lmaydi");
  const { supabase, org } = await current();
  const { data: a } = await supabase.from("appointments").select("starts_at,ends_at").eq("id", id).eq("organization_id", org).in("status", ["pending", "confirmed"]).maybeSingle();
  if (!a) return msg("/appointments", "O‘zgartirib bo‘lmadi.");
  const end = new Date(start.getTime() + Date.parse(a.ends_at) - Date.parse(a.starts_at));
  const { data, error } = await supabase.from("appointments").update({ starts_at: start.toISOString(), ends_at: end.toISOString() }).eq("id", id).select("id");
  msg(`/appointments?date=${v.data.date}`, error?.code === "23P01" ? "Bu xodim shu vaqtda band." : error?.code === "P0001" ? error.message : error || !data?.length ? "O‘zgartirib bo‘lmadi." : "Saqlandi.");
}
