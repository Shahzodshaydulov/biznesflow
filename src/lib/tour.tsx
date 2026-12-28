"use client";
import { useEffect, useState } from "react";
import { T } from "@/i18n/client";

const steps = [
  ["/dashboard", "Boshqaruv", "Tushum, xarajat, foyda va bugungi yozuvlar shu yerda."],
  ["/services", "Xizmatlar", "Avval xizmatlaringizni narxi va davomiyligi bilan qo‘shing."],
  ["/employees", "Xodimlar", "Xodim qo‘shing va taklif havolasini yuboring."],
  ["/settings", "Sozlamalar", "Ish vaqti, hudud va Telegramni shu yerda sozlang."],
  ["/appointments", "Yozuvlar", "Mijozni yozing, tasdiqlang va to‘lovni kiriting."],
  ["/customers", "Mijozlar", "Mijozlar ro‘yxati, tahlili va chegirmalar."],
  ["/assistant", "AI yordamchi", "Biznesingiz haqida savol bering."],
];
const KEY = "tour-done";
const menu = (open: boolean) => window.dispatchEvent(new CustomEvent("tour-menu", { detail: open }));

export function Tour() {
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState<DOMRect | null>(null);
  useEffect(() => {
    const start = () => setStep(0);
    window.addEventListener("start-tour", start);
    let seen = false;
    try { seen = !!localStorage.getItem(KEY); } catch {}
    if (!seen) start();
    return () => window.removeEventListener("start-tour", start);
  }, []);
  useEffect(() => {
    if (step === null) return;
    menu(true);
    const measure = () => setBox(document.querySelector(`[data-tour="${steps[step][0]}"]`)?.getBoundingClientRect() ?? null);
    const timer = setTimeout(() => { document.querySelector(`[data-tour="${steps[step][0]}"]`)?.scrollIntoView({ block: "nearest" }); measure(); }, 80);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure);
    return () => { clearTimeout(timer); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure); };
  }, [step]);
  if (step === null || !box) return null;
  const close = () => { try { localStorage.setItem(KEY, "1"); } catch {} menu(false); setStep(null); };
  const wide = window.innerWidth >= 1024;
  return <div role="dialog" aria-modal="true" aria-label={steps[step][1]} className="fixed inset-0 z-[60]">
    <div className="fixed rounded-lg border-2 border-emerald-300 transition-all duration-500" style={{ top: box.top - 4, left: box.left - 4, width: box.width + 8, height: box.height + 8, boxShadow: "0 0 0 9999px rgba(15,10,50,.65)" }} />
    <span aria-hidden className="fixed animate-bounce text-4xl transition-all duration-500" style={{ top: box.bottom - 12, left: box.left + Math.min(box.width - 24, 110) }}>👆</span>
    <div className="fixed rounded-2xl bg-white p-5 text-slate-800 shadow-2xl transition-all duration-500"
      style={wide ? { top: Math.max(12, Math.min(box.top - 20, window.innerHeight - 250)), left: box.right + 28, width: 320 } : { left: 12, right: 12, bottom: 12 }}>
      <p className="text-sm text-slate-500">{step + 1} / {steps.length}</p>
      <h2><T>{steps[step][1]}</T></h2>
      <p className="mt-1"><T>{steps[step][2]}</T></p>
      <div className="mt-4 flex gap-2">
        <button type="button" autoFocus onClick={() => (step + 1 < steps.length ? setStep(step + 1) : close())}><T>Tushundim</T></button>
        <button type="button" onClick={close} className="!w-auto !bg-slate-100 !text-slate-600"><T>O‘tkazib yuborish</T></button>
      </div>
    </div>
  </div>;
}
export function TourButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event("start-tour"))} className="!w-auto"><T>Tanishtiruvni qayta ko‘rish</T></button>;
}
