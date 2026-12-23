import { cookies } from "next/headers";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { today } from "@/lib/util";
import { Chat } from "./chat";

async function ask(_: string, f: FormData): Promise<string> {
  "use server";
  const question = String(f.get("q")).trim().slice(0, 500);
  if (!process.env.GROQ_API_KEY) return "AI yordamchi hali sozlanmagan: GROQ_API_KEY kiritilmagan.";
  const { supabase, org } = await current();
  const allow = await supabase.rpc("ai_allow", { p_org: org });
  if (!allow.data) return "Ruxsat yo‘q yoki kunlik 30 ta savol limiti tugadi.";
  const to = today(), from = `${to.slice(0, 8)}01`;
  const [s, staff] = await Promise.all([supabase.rpc("stats", { p_org: org, p_from: from, p_to: to }), supabase.rpc("staff_report", { p_org: org, p_from: from, p_to: to })]);
  if (s.error || staff.error) return "Ma’lumotni yuklab bo‘lmadi.";
  // Mijozlarning shaxsiy ma’lumotlari AI xizmatiga yuborilmaydi
  const context = JSON.stringify({ stats: s.data, staff: (staff.data as { done: number; sales: number }[]).map((x, i) => ({ xodim: i + 1, done: x.done, sales: x.sales })) });
  // Bitta so‘rov va qat’iy vaqt chegarasi: sahifa qulab tushmasligi uchun
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST", signal: AbortSignal.timeout(20000),
    headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", reasoning_effort: "low", max_completion_tokens: 1500,
      messages: [
        { role: "system", content: `${(await cookies()).get("lang")?.value === "ru" ? "Отвечай только на русском языке. " : ""}Sen biznes yordamchisisan. Qisqa (150 so‘zgacha), oddiy matn bilan javob ber (ko‘rsatma bo‘lmasa o‘zbek lotin tilida), jadval va belgilarsiz. Faqat berilgan ma’lumotga tayan. Shu oy: ${context}` },
        { role: "user", content: question },
      ],
    }),
  }).catch(() => null);
  if (!res) return "AI javobi juda uzoq kutildi. Qayta urinib ko‘ring.";
  if (res.status === 429) return "Bepul limit vaqtincha tugadi. Birozdan keyin urinib ko‘ring.";
  if (!res.ok) return `AI xizmati javob bermadi (xato ${res.status}). Birozdan keyin urinib ko‘ring.`;
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return body.choices?.[0]?.message?.content || "Javob bo‘sh qaytdi. Qayta urinib ko‘ring.";
}
export default function Page() {
  return <Shell title="AI yordamchi"><Chat ask={ask} /></Shell>;
}
