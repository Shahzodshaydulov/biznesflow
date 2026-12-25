"use client";
import { T, Input } from "@/i18n/client";
import { useActionState } from "react";
export function Chat({ ask }: { ask: (s: string, f: FormData) => Promise<string> }) {
  const [answer, action, busy] = useActionState(ask, "");
  const ready = ["Bu oy tushumim qancha?", "Qaysi xizmat ko‘proq tanlanyapti?", "Daromadni qanday oshiraman?", "Qaysi xodim eng yaxshi ishlayapti?"];
  return <>
    <div className="flex flex-wrap gap-2">{ready.map((q) => <form key={q} action={action}><input type="hidden" name="q" value={q} />
      <button disabled={busy} className="!w-auto !min-h-0 !rounded-full border border-indigo-200 !bg-white !py-1.5 text-sm !text-indigo-700"><T>{q}</T></button></form>)}</div>
    <form action={action} className="space-y-2"><Input name="q" aria-label="Savol" placeholder="Masalan: daromadni qanday oshiraman?" required /><button disabled={busy}><T>{busy ? "Javob yozilmoqda…" : "So‘rash"}</T></button></form>
    {answer && <p role="status" className="whitespace-pre-wrap rounded-2xl border border-indigo-200 bg-white p-5">{answer}</p>}
  </>;
}
