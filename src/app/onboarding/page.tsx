import { T, Input } from "@/i18n/client";
import { Submit } from "@/lib/submit";
import Link from "next/link";
import { createOrg } from "../actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1><T>Biznesingizni yarating</T></h1>{xabar && <p role="status"><T>{xabar}</T></p>}
    <form action={createOrg} className="space-y-3"><Input name="name" type="text" placeholder="Biznes nomi" aria-label="Biznes nomi" required /><Input name="slug" type="text" placeholder="Sahifa manzili, masalan: go-zal-salon" aria-label="Sahifa manzili, masalan: go-zal-salon" required /><Input name="owner" type="text" placeholder="Ismingiz" aria-label="Ismingiz" required /><Submit><T>Biznes yaratish</T></Submit></form><Link href="/"><T>Bosh sahifa</T></Link></main>;
}
