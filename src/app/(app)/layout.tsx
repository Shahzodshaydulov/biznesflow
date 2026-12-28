import { Tour } from "@/lib/tour";
import { Nav, Tabs } from "@/lib/nav";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen lg:flex">
    <aside className="flex flex-row flex-wrap items-center gap-3 lg:flex-col lg:items-stretch lg:gap-4 bg-gradient-to-b from-[#1e1b4b] to-[#3b2a80] p-4 lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0">
      <p className="flex items-center gap-2 px-2 text-xl font-bold text-white"><img src="/icon.svg" alt="" className="h-8 w-8" />BiznesFlow</p>
      <Nav />
    </aside>
    <main className="plain content w-full min-w-0 mx-auto max-w-7xl space-y-5 p-4 sm:p-8 lg:pt-12"><Tabs />{children}<Tour /></main>
  </div>;
}
