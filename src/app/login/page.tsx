import Link from "next/link";
import { login } from "../actions";
import { Submit } from "@/lib/submit";
import { T, Input } from "@/i18n/client";

export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1><T>Kirish</T></h1>{xabar && <p role="alert"><T>{xabar}</T></p>}
    <form action={login} className="space-y-3">
      <Input name="login" placeholder="Login" aria-label="Login" autoCapitalize="none" autoComplete="username" required />
      <Input name="password" type="password" placeholder="Parol" aria-label="Parol" autoComplete="current-password" required />
      <Submit><T>Kirish</T></Submit></form>
    <a href="https://t.me/biznesflowbot?start=parol" target="_blank" rel="noreferrer"><T>Parolni unutdingizmi?</T></a>
    <Link href="/register"><T>Akkaunt yaratish</T></Link></main>;
}
