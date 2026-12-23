import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function db() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach((c) => store.set(c.name, c.value, c.options)); }
        catch { /* Server Component: proxy.ts yangilaydi */ }
      },
    },
  });
}
