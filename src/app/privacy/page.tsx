import Link from "next/link";
import { cookies } from "next/headers";

const text = {
  uz: ["Maxfiylik siyosati", "Biz ism, telefon, email va yozuv ma’lumotlarini yozilish xizmatini ko‘rsatish uchun yig‘amiz.", "Mijoz ma’lumotlarini u yozilgan biznes ko‘radi.", "Ma’lumotlar chet eldagi serverlarda (Supabase, Netlify) saqlanadi. Xabarlar Telegram orqali yuboriladi.", "AI yordamchiga biznesning umumiy ko‘rsatkichlari va yozilgan savol yuboriladi (Google, Groq). Savolga shaxsiy ma’lumot yozmang.", "Ma’lumotlaringizni tuzatish yoki o‘chirish uchun yozilgan biznesingizga murojaat qiling.", "Bosh sahifa"],
  ru: ["Политика конфиденциальности", "Мы собираем имя, телефон, почту и данные записи, чтобы оказывать услугу записи.", "Данные клиента видит бизнес, к которому он записался.", "Данные хранятся на серверах за рубежом (Supabase, Netlify). Сообщения отправляются через Telegram.", "ИИ-помощнику передаются общие показатели бизнеса и текст вопроса (Google, Groq). Не пишите в вопросе личные данные.", "Чтобы исправить или удалить данные, обратитесь в бизнес, к которому вы записывались.", "Главная"],
};
export default async function Page() {
  const [title, ...rest] = text[(await cookies()).get("lang")?.value === "ru" ? "ru" : "uz"];
  return <main><h1>{title}</h1>{rest.slice(0, -1).map((p) => <p key={p}>{p}</p>)}<Link href="/">{rest.at(-1)}</Link></main>;
}
