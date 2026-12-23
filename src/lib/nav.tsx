"use client";
import { T } from "@/i18n/client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["/dashboard", "Boshqaruv"], ["/appointments", "Yozuvlar"], ["/customers", "Mijozlar"], ["/services", "Xizmatlar"], ["/employees", "Xodimlar"], ["/finance", "Moliya"], ["/staff-report", "Xodimlar tahlili"], ["/customer-report", "Mijozlar tahlili"], ["/loyalty", "Chegirmalar"], ["/branches", "Filiallar"], ["/assistant", "AI yordamchi"], ["/settings", "Ish vaqti"]];
export function Nav() {
  const path = usePathname();
  return <nav className="flex gap-1 overflow-x-auto lg:flex-col">{links.map(([href, name]) =>
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      className={`whitespace-nowrap rounded-lg px-3 py-2 ${path === href ? "!text-white bg-indigo-500" : "!text-indigo-100 hover:bg-white/10"}`}><T>{name}</T></Link>)}</nav>;
}
