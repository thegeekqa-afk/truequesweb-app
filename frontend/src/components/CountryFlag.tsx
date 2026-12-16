import {
  AR, BO, CL, CO, CR, CU, DO, EC, ES, GQ, GT, HN, MX, NI, PA, PE, PR, PY, SV, UY, VE,
} from "country-flag-icons/react/3x2";
import { countryCode, type CountryCode } from "@/lib/countries";
import { cn } from "@/lib/utils";

// SVG (no emoji): los emojis de bandera no se ven en Chrome sobre Windows.
const FLAGS: Record<CountryCode, typeof AR> = {
  AR, BO, CL, CO, CR, CU, DO, EC, ES, GQ, GT, HN, MX, NI, PA, PE, PR, PY, SV, UY, VE,
};

export function CountryFlag({ country, className }: { country: string; className?: string }) {
  const code = countryCode(country);
  if (!code) return null;
  const Flag = FLAGS[code];
  return (
    <Flag
      title={country}
      aria-label={country}
      className={cn("inline-block h-3 w-[1.125rem] shrink-0 rounded-[2px] shadow-sm", className)}
    />
  );
}
