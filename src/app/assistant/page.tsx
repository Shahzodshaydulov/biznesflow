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
  // Bitta so‘rov va qat’iy vaqt chegarasi: sahifa qulab tushmasligi uchun
  const model = process.env.AI_MODEL || "gemini-3.5-flash-lite";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST", signal: AbortSignal.timeout(20000),
    headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `Sen biznes yordamchisisan. O‘zbek tilida qisqa (150 so‘zgacha), oddiy matn bilan javob ber. Faqat berilgan ma’lumotga tayan. Shu oy: ${context}` }] },
      contents: [{ role: "user", parts: [{ text: question }] }],
    }),
  }).catch(() => null);
  if (!res) return "AI javobi juda uzoq kutildi. Qayta urinib ko‘ring.";
  if (res.status === 500 || res.status === 503) return "AI xizmati hozir band. Birozdan keyin urinib ko‘ring.";
  if (res.status === 429) return "Bepul limit vaqtincha tugadi. Birozdan keyin urinib ko‘ring.";
  if (!res.ok) return `AI xizmati javob bermadi (xato ${res.status}). Kalit va model nomini tekshiring.`;
  const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  return body.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") || "Javob bo‘sh qaytdi.";
}
export default function Page() {
  return <Shell title="AI yordamchi"><Chat ask={ask} /></Shell>;
}
