"use client";
import { useState } from "react";
import { regions, categories } from "./places";
import { Select, Option, T } from "@/i18n/client";

export function ProfileFields({ region = "", district = "", chosen = [] as string[] }) {
  const [r, setR] = useState(region);
  return <>
    <Select name="region" aria-label="Viloyat" required value={r} onChange={(e) => setR(e.target.value)}><Option value="">Viloyatni tanlang</Option>{Object.keys(regions).map((x) => <option key={x}>{x}</option>)}</Select>
    <Select key={r} name="district" aria-label="Tuman" required defaultValue={r === region ? district : ""}><Option value="">Tuman yoki shaharni tanlang</Option>{(regions[r] ?? []).map((x) => <option key={x}>{x}</option>)}</Select>
    <fieldset className="col-span-full text-sm"><legend className="mb-1 font-semibold"><T>Xizmat turlari (bir nechtasini tanlash mumkin)</T></legend>
      <div className="flex flex-wrap gap-2">{categories.map((c) => <label key={c} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1">
        <input type="checkbox" name="categories" value={c} defaultChecked={chosen.includes(c)} className="!h-4 !w-4" /><T>{c}</T></label>)}</div>
    </fieldset>
  </>;
}
