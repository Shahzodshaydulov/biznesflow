import { Submit } from "@/lib/submit";
import Link from "next/link";
import { createOrg } from "../actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ xabar?: string }> }) {
  const { xabar } = await searchParams;
  return <main><h1>Biznesingizni yarating</h1>{xabar && <p role="status">{xabar}</p>}
    <form action={createOrg} className="space-y-3"><input name="name" type="text" placeholder="Biznes nomi" aria-label="Biznes nomi" required /><input name="slug" type="text" placeholder="Sahifa manzili, masalan: go-zal-salon" aria-label="Sahifa manzili, masalan: go-zal-salon" required /><input name="owner" type="text" placeholder="Ismingiz" aria-label="Ismingiz" required /><Submit>Biznes yaratish</Submit></form><Link href="/">Bosh sahifa</Link></main>;
}
