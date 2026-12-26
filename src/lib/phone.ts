/** Har qanday yozuvni +998XXXXXXXXX ko‘rinishiga keltiradi; noto‘g‘ri bo‘lsa "". */
export function uzPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("998")) d = d.slice(3);
  return d.length === 9 ? `+998${d}` : "";
}
/** Login ichki email manziliga aylanadi; eski foydalanuvchilar email bilan kiraveradi. */
export function loginEmail(login: string) {
  const l = login.trim().toLowerCase();
  if (l.includes("@")) return l;
  return /^[a-z0-9_]{3,20}$/.test(l) ? `${l}@users.biznesflow.netlify.app` : "";
}
