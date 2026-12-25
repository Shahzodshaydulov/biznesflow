import Link from "next/link";
import { T } from "@/i18n/client";
export function Consent() {
  return <label className="flex items-start gap-2 text-sm"><input type="checkbox" required className="!mt-1 !h-4 !w-4 shrink-0" />
    <span><T>Ma’lumotlarim qayta ishlanishiga roziman.</T> <Link href="/privacy" target="_blank"><T>Maxfiylik siyosati</T></Link></span></label>;
}
