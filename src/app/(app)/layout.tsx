import { Nav, Tabs } from "@/lib/nav";
import { logout } from "@/app/actions";
import { Submit } from "@/lib/submit";
import { T } from "@/i18n/client";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen lg:flex">
    <aside className="flex flex-col gap-4 bg-gradient-to-b from-[#1e1b4b] to-[#3b2a80] p-4 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0">
      <p className="flex items-center gap-2 px-2 text-xl font-bold text-white"><img src="/icon.svg" alt="" className="h-8 w-8" />BiznesFlow</p>
      <Nav />
      <form action={logout} className="lg:mt-auto"><Submit className="!bg-white/10 hover:!bg-white/20"><T>Chiqish</T></Submit></form>
    </aside>
    <main className="plain content w-full min-w-0 max-w-5xl space-y-5 p-4 pt-12 sm:p-8 sm:pt-12"><Tabs />{children}</main>
  </div>;
}
