import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import type { City } from "@/types";

let cache: City[] | null = null;
let inFlight: Promise<City[]> | null = null;

function loadCities() {
  if (cache) return Promise.resolve(cache);
  if (!inFlight) {
    inFlight = api.get<City[]>("/cities").then((cities) => {
      cache = cities;
      return cities;
    });
  }
  return inFlight;
}

export function useCities() {
  const [cities, setCities] = useState<City[]>(cache ?? []);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    if (cache) return;
    loadCities().then((c) => {
      setCities(c);
      setLoading(false);
    });
  }, []);

  return { cities, loading };
}
