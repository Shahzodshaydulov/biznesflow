import { current } from "@/lib/org";

export async function GET() {
  const { supabase, org } = await current();
  const rows = ["sana,summa,tur"];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await supabase.from("payments").select("paid_at,amount_uzs,method").eq("organization_id", org).order("paid_at").range(i, i + 999);
    if (error) return new Response("Xatolik", { status: 500 });
    rows.push(...data.map((p) => `${p.paid_at},${p.amount_uzs},${p.method}`));
    if (data.length < 1000) break;
  }
  return new Response(rows.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=tolovlar.csv" } });
}
