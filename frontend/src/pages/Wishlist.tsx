import { useEffect, useState, type ComponentType, type FormEvent } from "react";
import { Link, Navigate, NavLink, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, MapPin, Search, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CityPicker } from "@/components/CityPicker";
import { ListingCard } from "@/components/ListingCard";
import { ListingImage } from "@/components/ListingImage";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/lib/authContext";
import { cn } from "@/lib/utils";
import type { Category, LikedListing, WishlistItem, WishlistSuggestions } from "@/types";

type SectionKey = "deseos" | "me-gustan";

const SECTIONS: { key: SectionKey; label: string; path: string; icon: ComponentType<{ className?: string }> }[] = [
  { key: "deseos", label: "Lo que busco", path: "/deseos", icon: Sparkles },
  { key: "me-gustan", label: "Artículos que me gustaron", path: "/deseos/me-gustan", icon: Heart },
];

/** Espera antes de buscar sugerencias mientras se escribe. */
export const SUGGESTIONS_DEBOUNCE_MS = 300;

export function Wishlist() {
  const { section = "deseos" } = useParams<{ section?: string }>();
  const [liked, setLiked] = useState<LikedListing[] | null>(null);

  useEffect(() => {
    api.get<LikedListing[]>("/likes").then(setLiked).catch(() => setLiked([]));
  }, []);

  const current = SECTIONS.find((s) => s.key === section);
  if (!current) return <Navigate to="/deseos" replace />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 lg:py-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 hidden px-3 text-xs font-medium uppercase tracking-wide text-neutral-500 lg:block">
            Mis deseos
          </p>
          <nav
            aria-label="Secciones de mis deseos"
            className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
          >
            {SECTIONS.map(({ key, label, path, icon: Icon }) => (
              <NavLink
                key={key}
                to={path}
                end
                className={({ isActive }) =>
                  cn(
                    "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-brand-400/10 font-medium text-brand-200"
                      : "text-neutral-400 hover:bg-white/5 hover:text-white"
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
                {key === "me-gustan" && liked && (
                  <span className="ml-auto rounded-full bg-white/10 px-2 text-xs text-neutral-300">{liked.length}</span>
                )}
              </NavLink>
            ))}
          </nav>
        </aside>

        <motion.section
          key={current.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="min-w-0"
          aria-labelledby="wishlist-section-title"
        >
          {current.key === "deseos" ? <WishesSection /> : <LikedSection liked={liked} />}
        </motion.section>
      </div>
    </div>
  );
}

/** Publicaciones a las que el usuario le dio al corazón. */
function LikedSection({ liked }: { liked: LikedListing[] | null }) {
  function handleRemoveLiked(listingId: string) {
    void listingId;
  }

  return (
    <>
      <h1 id="wishlist-section-title" className="text-2xl font-semibold text-white">
        Artículos que me gustaron
      </h1>
      <p className="mt-1 text-neutral-400">Las publicaciones a las que les diste al corazón.</p>

      {liked === null ? (
        <p className="mt-6 text-sm text-neutral-500">Cargando...</p>
      ) : liked.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-white/10 bg-ink-800/60 p-6 text-sm text-neutral-400">
          Aún no le das "me gusta" a ninguna publicación. Toca el corazón en un artículo del{" "}
          <Link to="/catalogo" className="text-brand-300 hover:underline">
            catálogo
          </Link>{" "}
          para guardarlo aquí.
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {liked.map((listing) => (
            <li key={listing.id} className="flex flex-col gap-2" data-testid="liked-listing">
              <ListingCard listing={listing} />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleRemoveLiked(listing.id)}
                aria-label={`Eliminar ${listing.title} de mis me gusta`}
              >
                <Trash2 className="h-4 w-4" /> Eliminar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Lo que el usuario busca, con sugerencias de publicaciones de su misma ciudad. */
function WishesSection() {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [cityId, setCityId] = useState<string | undefined>(user?.city?.id);
  const [loading, setLoading] = useState(false);

  function refresh() {
    api.get<WishlistItem[]>("/wishlist").then(setItems);
  }

  useEffect(() => {
    refresh();
    api.get<Category[]>("/categories").then(setCategories);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      await api.post("/wishlist", {
        title,
        description: description || undefined,
        categoryId: categoryId || undefined,
        cityId,
      });
      setTitle("");
      setDescription("");
      refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    await api.del(`/wishlist/${id}`).catch(() => {});
    refresh();
  }

  return (
    <>
      <h1 id="wishlist-section-title" className="text-2xl font-semibold text-white">
        Mis deseos
      </h1>
      <p className="mt-1 text-neutral-400">
        Publica qué estás buscando y te avisamos cuando alguien suba algo parecido.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-ink-800/60 p-6 backdrop-blur-sm"
      >
        <div>
          <Label htmlFor="wishTitle">Qué buscas</Label>
          <Input
            id="wishTitle"
            required
            autoComplete="off"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Suggestions query={title} cityId={cityId} />
        </div>
        <div>
          <Label htmlFor="wishDescription">Detalles (opcional)</Label>
          <Textarea id="wishDescription" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="wishCategory">Categoría (opcional)</Label>
            <Select id="wishCategory" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Cualquiera</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Ciudad</Label>
            <CityPicker value={cityId} onChange={setCityId} />
          </div>
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? "Guardando..." : "Agregar a mis deseos"}
        </Button>
      </form>

      <ul className="mt-8 space-y-3">
        {items.map((w) => (
          <li
            key={w.id}
            className="flex items-start justify-between rounded-xl border border-white/10 bg-ink-800/60 p-4"
          >
            <div>
              <p className="font-medium text-neutral-100">{w.title}</p>
              {w.description && <p className="mt-1 text-sm text-neutral-400">{w.description}</p>}
              <p className="mt-1 text-xs text-neutral-500">
                {w.category?.name ?? "Cualquier categoría"} ·{" "}
                {w.city ? `${w.city.name}, ${w.city.country}` : "Cualquier ciudad"}
              </p>
            </div>
            <button
              onClick={() => handleDelete(w.id)}
              className="text-neutral-500 hover:text-red-400"
              aria-label="Borrar"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {items.length === 0 && <p className="text-sm text-neutral-500">Aún no agregas nada a tu lista.</p>}
      </ul>
    </>
  );
}

/**
 * Mientras se escribe "Qué buscas", muestra las publicaciones existentes del
 * mismo país y ciudad que contienen esas palabras. Si ninguna coincide, no muestra nada.
 */
function Suggestions({ query, cityId }: { query: string; cityId: string | undefined }) {
  const [result, setResult] = useState<WishlistSuggestions | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) {
      setResult(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ q });
      if (cityId) params.set("cityId", cityId);
      api
        .get<WishlistSuggestions>(`/wishlist/suggestions?${params}`)
        .then((r) => !cancelled && setResult(r))
        .catch(() => !cancelled && setResult(null));
    }, SUGGESTIONS_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, cityId]);

  if (!result?.city || result.items.length === 0) return null;

  return (
    <section
      aria-label="Publicaciones que coinciden"
      className="mt-3 rounded-xl border border-brand-400/25 bg-brand-400/5 p-3"
    >
      <p className="flex items-center gap-1.5 text-xs text-brand-200">
        <Search className="h-3.5 w-3.5" />
        Ya hay {result.items.length === 1 ? "1 publicación" : `${result.items.length} publicaciones`} en{" "}
        <MapPin className="h-3.5 w-3.5" />
        {result.city.name}, {result.city.country} que coinciden con “{q}”:
      </p>
      <ul className="mt-2 space-y-1.5">
        {result.items.map((l) => (
          <li key={l.id} data-testid="wishlist-suggestion">
            <Link
              to={`/catalogo/${l.id}`}
              className="flex items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-white/5"
            >
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10">
                <ListingImage src={l.images[0]?.url} alt="" iconClassName="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-neutral-100">{l.title}</span>
                <span className="block truncate text-xs text-neutral-500">
                  {l.category.name} · {l.owner.name}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
