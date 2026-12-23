"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { T } from "@/i18n/client";

const groups = [
  ["Boshqaruv", [["/dashboard", "Boshqaruv"], ["/finance", "Moliya"]]],
  ["Yozuvlar", [["/appointments", "Yozuvlar"]]],
  ["Mijozlar", [["/customers", "Mijozlar"], ["/customer-report", "Tahlil"], ["/loyalty", "Chegirmalar"]]],
  ["Xodimlar", [["/employees", "Xodimlar"], ["/staff-report", "Tahlil"], ["/branches", "Filiallar"]]],
  ["Xizmatlar", [["/services", "Xizmatlar"]]],
  ["AI yordamchi", [["/assistant", "AI yordamchi"]]],
  ["Sozlamalar", [["/settings", "Sozlamalar"]]],
] as const;
const has = (items: readonly (readonly [string, string])[], path: string) => items.some(([h]) => h === path);

export function Nav() {
  const path = usePathname();
  return <nav className="flex gap-1 overflow-x-auto lg:flex-col">{groups.map(([name, items]) =>
    <Link key={name} href={items[0][0]} aria-current={has(items, path) ? "page" : undefined}
      className={`whitespace-nowrap rounded-lg px-3 py-2 ${has(items, path) ? "!text-white bg-indigo-500" : "!text-indigo-100 hover:bg-white/10"}`}><T>{name}</T></Link>)}</nav>;
}
export function Tabs() {
  const path = usePathname();
  const items = groups.find(([, i]) => has(i, path))?.[1];
  if (!items || items.length < 2) return null;
  return <div className="flex gap-1 overflow-x-auto border-b border-slate-200 pb-2">{items.map(([href, name]) =>
    <Link key={href} href={href} className={`whitespace-nowrap rounded-lg px-3 py-1.5 ${path === href ? "bg-indigo-600 !text-white" : "bg-white"}`}><T>{name}</T></Link>)}</div>;
}
