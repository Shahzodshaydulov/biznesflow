import { Consent } from "@/lib/consent";
import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import Link from "next/link";
import { register } from "../actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1><T>Ro‘yxatdan o‘tish</T></h1>{xabar && <p role="status"><T>{xabar}</T></p>}
    <form action={register} className="space-y-3"><Input name="name" type="text" placeholder="Ismingiz" aria-label="Ismingiz" required /><Input name="email" type="email" placeholder="Email" aria-label="Email" required /><Input name="password" type="password" placeholder="Parol" aria-label="Parol" required /><Consent /><Submit><T>Ro‘yxatdan o‘tish</T></Submit></form><Link href="/login"><T>Akkauntim bor</T></Link></main>;
}
