import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { today } from "@/lib/util";
import { Chat } from "./chat";

async function ask(_: string, f: FormData): Promise<string> {
  "use server";
  const question = String(f.get("q")).trim().slice(0, 500);
  if (!process.env.GEMINI_API_KEY) return "AI yordamchi hali sozlanmagan: GEMINI_API_KEY kiritilmagan.";
  const { supabase, org } = await current();
  const allow = await supabase.rpc("ai_allow", { p_org: org });
  if (!allow.data) return "Ruxsat yo‘q yoki kunlik 30 ta savol limiti tugadi.";
  const to = today(), from = `${to.slice(0, 8)}01`;
  const [s, staff] = await Promise.all([supabase.rpc("stats", { p_org: org, p_from: from, p_to: to }), supabase.rpc("staff_report", { p_org: org, p_from: from, p_to: to })]);
  if (s.error || staff.error) return "Ma’lumotni yuklab bo‘lmadi.";
  // Mijozlarning shaxsiy ma’lumotlari AI xizmatiga yuborilmaydi
  const context = JSON.stringify({ stats: s.data, staff: (staff.data as { done: number; sales: number }[]).map((x, i) => ({ xodim: i + 1, done: x.done, sales: x.sales })) });
  // Model band bo‘lsa (500/503), qayta urinib, zaxira modelga o‘tamiz
  const main = process.env.AI_MODEL || "gemini-3.8-flash";
  const key = process.env.GEMINI_API_KEY;
  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: `Sen biznes yordamchisisan. O‘zbek tilida qisqa, oddiy matn bilan javob ber. Faqat berilgan ma’lumotga tayan. Shu oy: ${context}` }] },
    contents: [{ role: "user", parts: [{ text: question }] }],
  });
  const call = (model: string) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST", headers: { "x-goog-api-key": key, "content-type": "application/json" }, body: payload,
  });
  let res = await call(main);
  for (const model of [main, "gemini-3.5-flash-lite"]) {
    if (res.status !== 500 && res.status !== 503) break;
    await new Promise((r) => setTimeout(r, 1500));
    res = await call(model);
  }
  if (res.status === 500 || res.status === 503) return "AI xizmati hozir band. Bir necha daqiqadan keyin qayta urinib ko‘ring.";
  if (res.status === 429) return "Bepul limit vaqtincha tugadi. Birozdan keyin urinib ko‘ring.";
  if (!res.ok) return `AI xizmati javob bermadi (xato ${res.status}). Kalit va model nomini tekshiring.`;
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  return body.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") || "Javob bo‘sh qaytdi.";
}
export default function Page() {
  return <Shell title="AI yordamchi"><Chat ask={ask} /></Shell>;
}
