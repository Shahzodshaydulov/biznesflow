import { Input } from "@/i18n/client";
export function PhoneInput({ defaultValue }: { defaultValue?: string }) {
  return <div className="flex items-stretch gap-2">
    <span className="flex items-center rounded-lg border border-slate-200 bg-slate-100 px-3 font-medium text-slate-600">+998</span>
    <Input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="90 123 45 67" aria-label="Telefon" defaultValue={defaultValue?.replace(/^\+998/, "")} required />
  </div>;
}
