import { T } from "@/i18n/client";
import Link from "next/link";

const sample = [["09:00", "Soch olish", "Sardor", "border-indigo-500 bg-indigo-50"], ["10:30", "Manikyur", "Nilufar", "border-emerald-500 bg-emerald-50"], ["12:00", "Soqol tekislash", "Jasur", "border-amber-500 bg-amber-50"], ["14:00", "Soch bo‘yash", "Nilufar", "border-violet-500 bg-violet-50"]];
export default function Home() {
  return <main className="plain mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-5 py-10 md:grid-cols-2">
    <section className="space-y-6">
      <p className="text-xl font-bold text-indigo-700"><T>BiznesFlow</T></p>
      <h1 className="!text-4xl sm:!text-5xl !leading-tight"><T>Mijozlar o‘zi yoziladi, siz ishingizni qilasiz</T></h1>
      <p className="text-lg text-slate-600"><T>Salon, barbershop va klinikalar uchun yozuvlar, mijozlar va tushum bitta joyda.</T></p>
      <p className="flex flex-wrap items-center gap-5">
        <Link href="/register" className="rounded-xl bg-indigo-600 px-6 py-3 !text-white"><T>Bepul boshlash</T></Link><Link href="/login"><T>Kirish</T></Link></p>
    </section>
    <section aria-label="Namunaviy kun jadvali" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl">
      <h2 className="mb-3"><T>Namunaviy kun jadvali</T></h2>
      {sample.map(([time, service, who, tone]) => <div key={time} className="flex gap-3 py-1.5">
        <span className="w-12 pt-3 text-sm text-slate-500">{time}</span>
        <div className={`flex-1 rounded-xl border-l-4 p-3 ${tone}`}><b><T>{service}</T></b><br /><span className="text-sm text-slate-600">{who}</span></div>
      </div>)}
    </section>
  </main>;
}
