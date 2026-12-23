import { T } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import { Nav, Tabs } from "./nav";
import { logout } from "@/app/actions";

export function Shell({ title, msg, children }: { title: string; msg?: string; children: React.ReactNode }) {
  return <div className="min-h-screen lg:flex">
    <aside className="flex flex-col gap-4 bg-gradient-to-b from-[#1e1b4b] to-[#3b2a80] p-4 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0">
      <p className="px-3 text-xl font-bold text-white"><T>BiznesFlow</T></p>
      <Nav />
      <form action={logout} className="lg:mt-auto"><Submit className="!bg-white/10 hover:!bg-white/20"><T>Chiqish</T></Submit></form>
    </aside>
    <main className="plain content w-full min-w-0 max-w-5xl space-y-5 p-4 sm:p-8">
      <Tabs />
      <h1><T>{title}</T></h1>
      {msg && <p role="status" className={`rounded-xl border px-4 py-3 ${/(saqlandi|qo‘shildi|yaratildi|o‘chirildi)\.$/i.test(msg) ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}><T>{msg}</T></p>}
      {children}
    </main>
  </div>;
}
