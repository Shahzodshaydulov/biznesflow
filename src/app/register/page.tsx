import Link from "next/link";
import { register } from "../actions";
import { Consent } from "@/lib/consent";
import { PhoneInput } from "@/lib/phone-input";
import { Submit } from "@/lib/submit";
import { T, Input } from "@/i18n/client";

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1><T>Ro‘yxatdan o‘tish</T></h1>{xabar && <p role="alert"><T>{xabar}</T></p>}
    <form action={register} className="space-y-3">
      <Input name="name" placeholder="Ismingiz" aria-label="Ismingiz" autoComplete="name" required />
      <Input name="login" placeholder="Login (masalan: ali_salon)" aria-label="Login (masalan: ali_salon)" autoCapitalize="none" autoComplete="username" minLength={3} maxLength={20} required />
      <PhoneInput />
      <Input name="password" type="password" placeholder="Parol (kamida 8 belgi)" aria-label="Parol (kamida 8 belgi)" autoComplete="new-password" minLength={8} required />
      <Consent /><Submit><T>Ro‘yxatdan o‘tish</T></Submit></form>
    <Link href="/login"><T>Akkauntim bor</T></Link></main>;
}
