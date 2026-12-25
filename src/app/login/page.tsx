import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import Link from "next/link";
import { login } from "../actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1><T>Kirish</T></h1>{xabar && <p role="status"><T>{xabar}</T></p>}
    <form action={login} className="space-y-3"><Input name="email" type="email" placeholder="Email" aria-label="Email" required /><Input name="password" type="password" placeholder="Parol" aria-label="Parol" required /><Submit><T>Kirish</T></Submit></form><Link href="/forgot-password"><T>Parolni unutdingizmi?</T></Link><Link href="/register"><T>Akkaunt yaratish</T></Link></main>;
}
