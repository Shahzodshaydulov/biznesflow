"use client";
import { createContext, useContext } from "react";
import { ru } from "./dict";

const Lang = createContext("uz");
const flags: Record<string, React.ReactNode> = {
  uz: <svg viewBox="0 0 18 12" className="h-3 w-[18px]" aria-hidden><path fill="#0099b5" d="M0 0h18v4H0z"/><path fill="#fff" d="M0 4h18v4H0z"/><path fill="#1eb53a" d="M0 8h18v4H0z"/><path stroke="#ce1126" strokeWidth=".3" d="M0 4h18M0 8h18"/><circle cx="3" cy="2" r="1.3" fill="#fff"/><circle cx="3.6" cy="2" r="1.2" fill="#0099b5"/></svg>,
  ru: <svg viewBox="0 0 18 12" className="h-3 w-[18px]" aria-hidden><path fill="#fff" d="M0 0h18v4H0z"/><path fill="#0039a6" d="M0 4h18v4H0z"/><path fill="#d52b1e" d="M0 8h18v4H0z"/></svg>,
};
const codes: Record<string, string> = { uz: "UZB", ru: "RUS" };
export function LangProvider({ lang, children }: { lang: string; children: React.ReactNode }) {
  const pick = (l: string) => { document.cookie = `lang=${l}; path=/; max-age=31536000`; location.reload(); };
  return <Lang.Provider value={lang}>{children}
    <details className="absolute right-3 top-3 z-50 text-xs font-semibold text-slate-700">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 shadow">{flags[lang]}{codes[lang]} ▾</summary>
      <div className="absolute right-0 mt-1 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
        {["uz", "ru"].map((l) => <button key={l} type="button" onClick={() => pick(l)} aria-pressed={lang === l}
          className="flex !min-h-0 items-center gap-1.5 !rounded-md !bg-transparent !px-2 !py-1 !text-slate-700 hover:!bg-slate-100">{flags[l]}{codes[l]}</button>)}
      </div>
    </details></Lang.Provider>;
}
function useTr() {
  const lang = useContext(Lang);
  return (s: string) => {
    if (lang !== "ru") return s;
    const key = s.trim();
    return ru[key] ? s.replace(key, ru[key]) : s.replaceAll("so‘m", "сум").replace(", qoldiq ", ", остаток ");
  };
}
// Matn va raqamlardan iborat bo‘laklarni bitta satrga yig‘adi
const flat = (c: React.ReactNode) => Array.isArray(c) && c.every((x) => typeof x === "string" || typeof x === "number") ? c.join("") : c;
export function T({ children }: { children?: React.ReactNode }) {
  const tr = useTr();
  const c = flat(children);
  return <>{typeof c === "string" ? tr(c) : c}</>;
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
  const c = flat(children);
  return <option {...p}>{typeof c === "string" ? tr(c) : c}</option>;
}
