import { Submit } from "@/lib/submit";
import Link from "next/link";
import { login } from "../actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1>Kirish</h1>{xabar && <p role="status">{xabar}</p>}
    <form action={login} className="space-y-3"><input name="email" type="email" placeholder="Email" aria-label="Email" required /><input name="password" type="password" placeholder="Parol" aria-label="Parol" required /><Submit>Kirish</Submit></form><Link href="/register">Akkaunt yaratish</Link></main>;
}
