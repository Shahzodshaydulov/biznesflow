import { regions, categories } from "./places";
export function readProfile(f: FormData) {
  const region = String(f.get("region")), district = String(f.get("district"));
  const chosen = f.getAll("categories").map(String).filter((c) => categories.includes(c));
  return regions[region]?.includes(district) && chosen.length ? { region, district, categories: chosen } : null;
}
