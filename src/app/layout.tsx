import "./globals.css";
import { Onest } from "next/font/google";

const onest = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], display: "swap" });
import { cookies } from "next/headers";
import { LangProvider } from "@/i18n/client";
export const metadata = {
  title: "BiznesFlow — salon va servislar uchun onlayn yozilish tizimi",
  description: "BiznesFlow: mijozlar, yozuvlar, xodimlar va daromadni bitta joyda boshqaring. Salon, sartaroshxona, klinika va avtoservislar uchun onlayn yozilish va Telegram bot.",
};
export default async function Layout({ children }: { children: React.ReactNode }) {
  const lang = (await cookies()).get("lang")?.value === "ru" ? "ru" : "uz";
  return <html lang={lang} translate="no"><body className={onest.className}><LangProvider lang={lang}>{children}</LangProvider></body></html>;
}
