import { redirect } from "next/navigation";
export const money = (n: number) => `${Number(n).toLocaleString("ru-RU")} so‘m`;
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tashkent" });
export function done(path: string, error: unknown, ok = "Saqlandi."): never {
  redirect(`${path}?xabar=${encodeURIComponent(error ? "Saqlab bo‘lmadi. Ruxsatingizni tekshiring." : ok)}`);
}
