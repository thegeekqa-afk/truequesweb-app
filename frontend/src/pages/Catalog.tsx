import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search } from "lucide-react";
import { CategoryFilter } from "@/components/CategoryFilter";
import { ListingCard } from "@/components/ListingCard";
import { DistanceFilter } from "@/components/DistanceFilter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/lib/apiClient";
import type { Category, ListingsResponse, ListingType } from "@/types";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const } },
};

export function Catalog() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [listingType, setListingType] = useState<ListingType | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [data, setData] = useState<ListingsResponse | null>(null);

  const [distanceActive, setDistanceActive] = useState(false);
  const [refCityId, setRefCityId] = useState<string | undefined>(undefined);
  const [radiusKm, setRadiusKm] = useState(50);

  useEffect(() => {
    api.get<Category[]>("/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeCategory) params.set("category", activeCategory);
    if (query) params.set("q", query);
    if (listingType) params.set("type", listingType.toLowerCase());
    if (distanceActive && refCityId) {
      params.set("cityId", refCityId);
      params.set("radiusKm", String(radiusKm));
    }
    const handle = setTimeout(() => {
      api
        .get<ListingsResponse>(`/listings?${params.toString()}`)
        .then(setData)
        .catch(() => {});
    }, 250);
    return () => clearTimeout(handle);
  }, [activeCategory, query, listingType, distanceActive, refCityId, radiusKm]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-14">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="text-3xl font-semibold text-white">Catálogo</h1>
        <p className="mt-1 text-neutral-400">Explora publicaciones disponibles para trueque.</p>
      </motion.div>

      <div className="mt-6 flex flex-col gap-4">
        <div className="flex gap-2">
          {(
            [
              [null, "Todo"],
              ["ITEM", "Objetos"],
              ["SERVICE", "Servicios"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={label}
              type="button"
              size="sm"
              variant={listingType === value ? "default" : "outline"}
              onClick={() => setListingType(value)}
              className={cn(listingType !== value && "border-white/10")}
            >
              {label}
            </Button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <Input
              placeholder="Buscar publicaciones..."
              className="pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <CategoryFilter categories={categories} active={activeCategory} onChange={setActiveCategory} />
        </div>
        <DistanceFilter
          active={distanceActive}
          cityId={refCityId}
          radiusKm={radiusKm}
          onToggle={setDistanceActive}
          onCityChange={setRefCityId}
          onRadiusChange={setRadiusKm}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${activeCategory}-${query}-${listingType}-${distanceActive}-${refCityId}-${radiusKm}`}
          variants={container}
          initial="hidden"
          animate="show"
          className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {data?.items.map((listing) => (
            <motion.div key={listing.id} variants={item}>
              <ListingCard listing={listing} />
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>

      {data && data.items.length === 0 && (
        <p className="mt-10 text-center text-neutral-500">No hay publicaciones con esos filtros.</p>
      )}
    </div>
  );
}
