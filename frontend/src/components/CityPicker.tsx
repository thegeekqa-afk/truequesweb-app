import { useEffect, useMemo, useState } from "react";
import { Select } from "@/components/ui/select";
import { useCities } from "@/lib/useCities";

export function CityPicker({
  value,
  onChange,
  required,
}: {
  value: string | undefined;
  onChange: (cityId: string) => void;
  required?: boolean;
}) {
  const { cities } = useCities();
  const selectedCity = cities.find((c) => c.id === value);
  const [country, setCountry] = useState(selectedCity?.country ?? "");

  useEffect(() => {
    if (selectedCity && selectedCity.country !== country) {
      setCountry(selectedCity.country);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const countries = useMemo(
    () => Array.from(new Set(cities.map((c) => c.country))).sort(),
    [cities]
  );
  const citiesInCountry = useMemo(
    () => cities.filter((c) => c.country === country),
    [cities, country]
  );

  useEffect(() => {
    if (!country && countries.length > 0) {
      setCountry(countries[0]);
    }
  }, [country, countries]);

  return (
    <div className="grid grid-cols-2 gap-3">
      <Select
        value={country}
        required={required}
        onChange={(e) => {
          setCountry(e.target.value);
          const first = cities.find((c) => c.country === e.target.value);
          if (first) onChange(first.id);
        }}
      >
        {countries.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
      <Select value={value ?? ""} required={required} onChange={(e) => onChange(e.target.value)}>
        {citiesInCountry.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
