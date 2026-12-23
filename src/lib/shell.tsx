import { T } from "@/i18n/client";

export function Shell({ title, msg, children }: { title: string; msg?: string; children: React.ReactNode }) {
  return <>
    <h1><T>{title}</T></h1>
    {msg && <p role="status" className={`rounded-xl border px-4 py-3 ${/(saqlandi|qo‘shildi|yaratildi|o‘chirildi)\.$/i.test(msg) ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}><T>{msg}</T></p>}
    {children}
  </>;
}
