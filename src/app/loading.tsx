import { T } from "@/i18n/client";
export default function Loading() {
  return <div role="status" className="grid min-h-screen place-items-center"><div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" /><span className="sr-only"><T>Yuklanmoqda</T></span></div>;
}
