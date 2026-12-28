import Link from "next/link";
import { cookies } from "next/headers";

const content = {
  uz: {
    title: "Mijozlar o‘zi yoziladi, siz ishingizni qilasiz",
    lead: "BiznesFlow — salon, sartaroshxona, klinika va avtoservislar uchun onlayn yozilish va biznes hisobini yuritish sayti.",
    start: "Bepul boshlash", login: "Kirish", more: "Imkoniyatlarni ko‘rish ↓", featuresTitle: "Sayt nima qila oladi?", stepsTitle: "Qanday boshlanadi?",
    features: [
      ["📅", "Onlayn yozilish", "Mijoz Telegram bot yoki sahifa orqali bo‘sh vaqtni tanlaydi. Bir vaqtga ikki kishi yozilmaydi."],
      ["🔔", "Xabar va eslatmalar", "Yangi yozuv sizga darhol keladi. Botdan yozilgan mijozga tasdiq va eslatma boradi."],
      ["👤", "Mijozlar bazasi", "Kim necha marta kelgan va qancha sarflaganini ko‘rasiz, doimiylarga chegirma berasiz."],
      ["💰", "Tushum va xarajat", "To‘lovlar, xarajatlar va sof foyda grafiklarda ko‘rinadi."],
      ["👥", "Xodimlar", "Har bir xodimning savdosi, bonus va jarimalar, filiallar."],
      ["🤖", "AI yordamchi", "Biznesingiz ko‘rsatkichlari haqida savol bering va maslahat oling."],
    ],
    steps: ["Ro‘yxatdan o‘ting va biznesingizni yarating", "Xizmatlar, xodimlar va ish vaqtini kiriting", "Bot havolasini mijozlarga yuboring — yozuvlar kela boshlaydi"],
  },
  ru: {
    title: "Клиенты записываются сами, а вы работаете",
    lead: "BiznesFlow — сайт онлайн-записи и учёта для салонов, барбершопов, клиник и автосервисов.",
    start: "Начать бесплатно", login: "Войти", more: "Посмотреть возможности ↓", featuresTitle: "Что умеет сайт?", stepsTitle: "Как начать?",
    features: [
      ["📅", "Онлайн-запись", "Клиент выбирает свободное время в Telegram-боте или на странице. Двойной записи не будет."],
      ["🔔", "Уведомления", "Новая запись сразу приходит вам. Клиент из бота получает подтверждение и напоминание."],
      ["👤", "База клиентов", "Видно, кто сколько раз приходил и потратил. Постоянным — скидки."],
      ["💰", "Выручка и расходы", "Оплаты, расходы и чистая прибыль на графиках."],
      ["👥", "Сотрудники", "Продажи каждого сотрудника, бонусы и штрафы, филиалы."],
      ["🤖", "ИИ-помощник", "Задайте вопрос о показателях бизнеса и получите совет."],
    ],
    steps: ["Зарегистрируйтесь и создайте бизнес", "Добавьте услуги, сотрудников и часы работы", "Отправьте клиентам ссылку на бота — записи начнут приходить"],
  },
};

export default async function Home() {
  const t = content[(await cookies()).get("lang")?.value === "ru" ? "ru" : "uz"];
  const cta = <p className="flex flex-wrap items-center justify-center gap-5">
    <Link href="/register" className="rounded-xl bg-indigo-600 px-6 py-3 !text-white">{t.start}</Link><Link href="/login">{t.login}</Link></p>;
  return <main className="plain mx-auto max-w-5xl space-y-20 px-5 py-14 text-center">
    <section className="flex min-h-[70vh] flex-col items-center justify-center gap-6">
      <img src="/logo.svg" alt="BiznesFlow" width={300} height={64} className="h-14 w-auto" />
      <h1 className="max-w-3xl !text-4xl !leading-tight sm:!text-5xl">{t.title}</h1>
      <p className="max-w-2xl text-lg text-slate-600">{t.lead}</p>
      {cta}<a href="#imkoniyatlar">{t.more}</a>
    </section>
    <section id="imkoniyatlar" className="scroll-mt-6 space-y-6">
      <h2 className="!text-3xl">{t.featuresTitle}</h2>
      <div className="grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">{t.features.map(([icon, name, text]) =>
        <article key={name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-3xl">{icon}</p><h3 className="mt-3 text-lg font-semibold">{name}</h3><p className="mt-1 text-slate-600">{text}</p></article>)}</div>
    </section>
    <section className="space-y-6">
      <h2 className="!text-3xl">{t.stepsTitle}</h2>
      <ol className="grid gap-4 text-left md:grid-cols-3">{t.steps.map((s, i) =>
        <li key={s} className="rounded-2xl bg-indigo-900 p-6 text-white"><b className="text-3xl text-emerald-300">{i + 1}</b><p className="mt-2">{s}</p></li>)}</ol>
      {cta}
    </section>
  </main>;
}
