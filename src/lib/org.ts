import { redirect } from "next/navigation";
import { db } from "./supabase";

/** Biznes ID brauzerdan emas, serverda a'zolikdan olinadi. */
export async function current() {
  const supabase = await db();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");
  const { data, error } = await supabase.from("organization_members").select("organization_id")
    .eq("user_id", auth.claims.sub).eq("active", true).order("created_at").limit(1);
  if (error) throw new Error("Ma’lumotni yuklab bo‘lmadi");
  if (!data.length) redirect("/onboarding");
  return { supabase, org: data[0].organization_id as string };
}
