import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Publicaciones/propuestas por página en la portada y el perfil. */
export const PAGE_SIZE = 20;

export function pageCount(total: number, pageSize = PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE) {
  return items.slice((page - 1) * pageSize, page * pageSize);
}

/** Números a mostrar: primera, última y vecinas de la actual, con "…" en los saltos. */
export function pageNumbers(page: number, totalPages: number): (number | "…")[] {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const pages = [...wanted].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  pages.forEach((p, i) => {
    if (i > 0 && p - pages[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

/**
 * Paginador. Solo aparece cuando hay más de una página
 * (es decir, más de `pageSize` elementos).
 */
export function Pagination({
  page,
  total,
  pageSize = PAGE_SIZE,
  onChange,
  label = "Paginación",
  className,
}: {
  page: number;
  total: number;
  pageSize?: number;
  onChange: (page: number) => void;
  label?: string;
  className?: string;
}) {
  const totalPages = pageCount(total, pageSize);
  if (totalPages <= 1) return null;

  const btn =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-xl border px-3 text-sm transition-colors disabled:pointer-events-none disabled:opacity-40";

  return (
    <nav aria-label={label} className={cn("mt-8 flex flex-wrap items-center justify-center gap-1.5", className)}>
      <button
        type="button"
        className={cn(btn, "border-white/10 text-neutral-300 hover:bg-white/5")}
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Página anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pageNumbers(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-neutral-500" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-label={`Página ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              btn,
              p === page
                ? "border-brand-400/50 bg-brand-400/15 font-semibold text-brand-200"
                : "border-white/10 text-neutral-300 hover:bg-white/5"
            )}
          >
            {p}
          </button>
        )
      )}
      <button
        type="button"
        className={cn(btn, "border-white/10 text-neutral-300 hover:bg-white/5")}
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Página siguiente"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
      <span className="w-full text-center text-xs text-neutral-500">
        Página {page} de {totalPages} · {total.toLocaleString("es-ES")} en total
      </span>
    </nav>
  );
}
