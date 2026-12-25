import "./globals.css";
import { cookies } from "next/headers";
import { LangProvider } from "@/i18n/client";
export const metadata = {
  title: "BiznesFlow — salon va servislar uchun onlayn yozilish tizimi",
  description: "BiznesFlow: mijozlar, yozuvlar, xodimlar va daromadni bitta joyda boshqaring. Salon, sartaroshxona, klinika va avtoservislar uchun onlayn yozilish va Telegram bot.",
};
export default async function Layout({ children }: { children: React.ReactNode }) {
  const lang = (await cookies()).get("lang")?.value === "ru" ? "ru" : "uz";
  return <html lang={lang} translate="no"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap" /></head><body><LangProvider lang={lang}>{children}</LangProvider></body></html>;
}
