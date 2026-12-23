import { Submit } from "@/lib/submit";
import Link from "next/link";
import { register } from "../actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1>Ro‘yxatdan o‘tish</h1>{xabar && <p role="status">{xabar}</p>}
    <form action={register} className="space-y-3"><input name="name" type="text" placeholder="Ismingiz" aria-label="Ismingiz" required /><input name="email" type="email" placeholder="Email" aria-label="Email" required /><input name="password" type="password" placeholder="Parol" aria-label="Parol" required /><Submit>Ro‘yxatdan o‘tish</Submit></form><Link href="/login">Akkauntim bor</Link></main>;
}
