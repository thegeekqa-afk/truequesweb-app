import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { ListingImage } from "@/components/ListingImage";
import { PublishedAt } from "@/components/PublishedAt";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types";

const STATUS: Record<Listing["status"], { label: string; className: string }> = {
  ACTIVE: { label: "Activa", className: "bg-lime-400/10 text-lime-300" },
  INACTIVE: { label: "Pausada", className: "bg-white/5 text-neutral-400" },
  TRADED: { label: "Intercambiada", className: "bg-brand-400/10 text-brand-300" },
};

/** Lista de mis publicaciones con acciones para ver, editar y borrar. */
export function MyListings({ listings, onDeleted }: { listings: Listing[]; onDeleted: () => void }) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setError(null);
    setDeletingId(id);
    try {
      await api.del(`/listings/${id}`);
      setConfirmingId(null);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo borrar la publicación");
    } finally {
      setDeletingId(null);
    }
  }

  if (listings.length === 0) {
    return (
      <p className="text-sm text-neutral-400">
        Aún no tienes publicaciones.{" "}
        <Link to="/publicar" className="text-brand-300 hover:underline">
          Crea la primera
        </Link>
        .
      </p>
    );
  }

  return (
    <>
      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
      <ul className="space-y-3">
        {listings.map((l) => {
          const confirming = confirmingId === l.id;
          return (
            <li
              key={l.id}
              data-testid="my-listing"
              className="rounded-2xl border border-white/10 bg-ink-800/60 p-3 sm:p-4"
            >
              <div className="flex items-center gap-4">
                <Link to={`/catalogo/${l.id}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10">
                  <ListingImage src={l.images[0]?.url} alt={l.title} iconClassName="h-5 w-5" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium text-neutral-100">{l.title}</p>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS[l.status].className)}>
                      {STATUS[l.status].label}
                    </span>
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-neutral-500">
                    <span>{l.category.name}</span>
                    <PublishedAt iso={l.createdAt} />
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Link to={`/catalogo/${l.id}`} title="Ver" aria-label={`Ver ${l.title}`}>
                    <Button variant="ghost" size="sm" className="px-2.5">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                  {l.status !== "TRADED" && (
                    <Link to={`/editar/${l.id}`} aria-label={`Editar ${l.title}`}>
                      <Button variant="ghost" size="sm" className="px-2.5">
                        <Pencil className="h-4 w-4" />
                        <span className="hidden sm:inline">Editar</span>
                      </Button>
                    </Link>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="px-2.5 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                    aria-label={`Borrar ${l.title}`}
                    onClick={() => setConfirmingId(confirming ? null : l.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Borrar</span>
                  </Button>
                </div>
              </div>
              {confirming && (
                <div
                  role="alertdialog"
                  aria-label={`Confirmar borrado de ${l.title}`}
                  className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm"
                >
                  <p className="text-neutral-300">
                    ¿Borrar <strong className="text-white">{l.title}</strong>? No se puede deshacer y se cancelan sus
                    propuestas.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setConfirmingId(null)}>
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={deletingId === l.id}
                      onClick={() => handleDelete(l.id)}
                    >
                      {deletingId === l.id ? "Borrando..." : "Sí, borrar"}
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
