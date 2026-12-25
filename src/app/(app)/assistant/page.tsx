import { cookies } from "next/headers";
import { current } from "@/lib/org";
import { Shell } from "@/lib/shell";
import { today } from "@/lib/util";
import { Chat } from "./chat";

async function ask(_: string, f: FormData): Promise<string> {
  "use server";
  const question = String(f.get("q")).trim().slice(0, 500);
  if (!process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) return "AI yordamchi hali sozlanmagan.";
  const { supabase, org } = await current();
  const allow = await supabase.rpc("ai_allow", { p_org: org });
  if (!allow.data) return "Ruxsat yo‘q yoki kunlik 30 ta savol limiti tugadi.";
  const to = today(), from = `${to.slice(0, 8)}01`;
  const [s, staff] = await Promise.all([supabase.rpc("stats", { p_org: org, p_from: from, p_to: to }), supabase.rpc("staff_report", { p_org: org, p_from: from, p_to: to })]);
  if (s.error || staff.error) return "Ma’lumotni yuklab bo‘lmadi.";
  // Mijozlarning shaxsiy ma’lumotlari AI xizmatiga yuborilmaydi
  // Ismlar AI xizmatiga yuborilmaydi: o‘rniga [X1], [X2] belgilari, javobda ismga almashtiriladi
  const team = staff.data as { name: string; done: number; sales: number }[];
  const context = JSON.stringify({ stats: s.data, staff: team.map((x, i) => ({ xodim: `[X${i + 1}]`, done: x.done, sales: x.sales })) });
  const hide = team.map((x, i) => [x.name, `[X${i + 1}]`]).sort((a, b) => b[0].length - a[0].length)
    .reduce((q, [name, tag]) => q.replaceAll(name, tag), question);
  const reveal = (t: string) => t.replace(/\[X(\d+)\]|\b(?:[Xx]odim|[Сс]отрудник)[ -]?(\d+)\b/g, (m, a, b) => team[Number(a ?? b) - 1]?.name ?? m);
  const russian = (await cookies()).get("lang")?.value === "ru";
  const system = `${russian ? "Отвечай только на грамотном русском языке." : "Faqat adabiy o‘zbek tilida, lotin yozuvida javob ber. Sodda, qisqa gaplar tuz. Turkcha, ruscha va inglizcha so‘zlarni aralashtirma, so‘zma-so‘z tarjima qilma. O‘, g‘ harflarini to‘g‘ri yoz. Foydalanuvchiga «siz» deb murojaat qil. Atamalar: tushum, xarajat, foyda, mijoz, xodim, xizmat, yozuv."}
Xodimlar [X1], [X2] kabi belgilangan: ular haqida gapirganda belgini kvadrat qavslari bilan aynan yozing, unga «xodim» so‘zini yoki raqam qo‘shmang.
Sen xizmat ko‘rsatuvchi biznes uchun maslahatchisan. 150 so‘zdan oshirma, jadval va maxsus belgilarsiz oddiy matn yoz. Faqat berilgan ma’lumotga tayan, pul birligi so‘m. Shu oy: ${context}`;
  // Avval Gemini (o‘zbekchasi yaxshiroq), ishlamasa Groq
  const post = (url: string, headers: Record<string, string>, body: object) =>
    fetch(url, { method: "POST", signal: AbortSignal.timeout(15000), headers: { ...headers, "content-type": "application/json" }, body: JSON.stringify(body) })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (process.env.GEMINI_API_KEY) {
    const g = await post(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.8-flash"}:generateContent`,
      { "x-goog-api-key": process.env.GEMINI_API_KEY },
      { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: hide }] }] });
    const text = (g?.candidates?.[0]?.content?.parts as { text?: string; thought?: boolean }[] | undefined)?.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    if (text) return reveal(text);
  }
  if (process.env.GROQ_API_KEY) {
    const r = await post("https://api.groq.com/openai/v1/chat/completions", { authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      { model: process.env.GROQ_MODEL || "openai/gpt-oss-120b", temperature: 0.3, max_completion_tokens: 1500,
        messages: [{ role: "system", content: system }, { role: "user", content: hide }] });
    const text = r?.choices?.[0]?.message?.content as string | undefined;
    if (text) return reveal(text);
  }
  return "AI xizmati hozir band. Birozdan keyin urinib ko‘ring.";
}
export default function Page() {
  return <Shell title="AI yordamchi"><Chat ask={ask} /></Shell>;
}
