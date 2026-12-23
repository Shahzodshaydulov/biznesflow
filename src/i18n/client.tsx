"use client";
import { createContext, useContext } from "react";
import { ru } from "./dict";

const Lang = createContext("uz");
export function LangProvider({ lang, children }: { lang: string; children: React.ReactNode }) {
  const pick = (l: string) => { document.cookie = `lang=${l}; path=/; max-age=31536000`; location.reload(); };
  return <Lang.Provider value={lang}>{children}
    <div className="fixed right-3 bottom-3 z-50 flex gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-lg">
      {[["uz", "O‘zbek"], ["ru", "Русский"]].map(([l, n]) => <button key={l} type="button" onClick={() => pick(l)} aria-pressed={lang === l}
        className={`!w-auto !min-h-0 !rounded-full !px-3 !py-1 text-sm ${lang === l ? "" : "!bg-transparent !text-slate-700"}`}>{n}</button>)}
    </div></Lang.Provider>;
}
function useTr() {
  const lang = useContext(Lang);
  return (s: string) => (lang === "ru" && ru[s.trim()] ? s.replace(s.trim(), ru[s.trim()]) : s);
}
export function T({ children }: { children?: React.ReactNode }) {
  const tr = useTr();
  return <>{typeof children === "string" ? tr(children) : children}</>;
}
export function Input(p: React.ComponentProps<"input">) {
  const tr = useTr();
  return <input {...p} placeholder={p.placeholder && tr(p.placeholder)} aria-label={p["aria-label"] && tr(p["aria-label"])} />;
}
export function Select(p: React.ComponentProps<"select">) {
  const tr = useTr();
  return <select {...p} aria-label={p["aria-label"] && tr(p["aria-label"])} />;
}
export function Option({ children, ...p }: React.ComponentProps<"option">) {
  const tr = useTr();
  return <option {...p}>{typeof children === "string" ? tr(children) : children}</option>;
}
