"use client";
import { useActionState } from "react";
export function Chat({ ask }: { ask: (s: string, f: FormData) => Promise<string> }) {
  const [answer, action, busy] = useActionState(ask, "");
  return <>
    <form action={action} className="space-y-2"><input name="q" aria-label="Savol" placeholder="Masalan: daromadni qanday oshiraman?" required /><button disabled={busy}>{busy ? "Javob yozilmoqda…" : "So‘rash"}</button></form>
    {answer && <p role="status" className="whitespace-pre-wrap rounded-2xl border border-indigo-200 bg-white p-5">{answer}</p>}
  </>;
}
