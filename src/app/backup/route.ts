import { current } from "@/lib/org";

export async function GET() {
  const { supabase, org } = await current();
  const { data: owner } = await supabase.from("subscriptions").select("id").eq("organization_id", org); // faqat egasi o‘qiy oladi
  if (!owner?.length) return new Response("Ruxsat yo‘q", { status: 403 });
  const out: Record<string, unknown[]> = {};
  for (const table of ["organization_members", "services", "customers", "appointments", "payments", "expenses"]) {
    out[table] = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await supabase.from(table).select("*").eq("organization_id", org).order("id").range(i, i + 999);
      if (error) return new Response("Xatolik", { status: 500 });
      out[table].push(...data);
      if (data.length < 1000) break;
    }
  }
  return new Response(JSON.stringify(out, null, 1), { headers: { "Content-Type": "application/json", "Content-Disposition": "attachment; filename=biznesflow-zaxira.json", "Cache-Control": "no-store" } });
}
