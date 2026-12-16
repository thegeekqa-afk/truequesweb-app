import { useState } from "react";
import { Star } from "lucide-react";
import { CONDITION_BY_STARS, CONDITION_LABELS, CONDITION_STARS } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { ListingCondition } from "@/types";

/** Estrellas de solo lectura para mostrar el estado de un artículo. */
export function ConditionStars({
  condition,
  showLabel = true,
  className,
}: {
  condition: ListingCondition;
  showLabel?: boolean;
  className?: string;
}) {
  const stars = CONDITION_STARS[condition];
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      title={`${CONDITION_LABELS[condition]} (${stars}/5)`}
    >
      <span className="inline-flex" aria-hidden>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={cn("h-3 w-3", n <= stars ? "fill-amber-400 text-amber-400" : "text-neutral-600")}
          />
        ))}
      </span>
      {showLabel && <span>{CONDITION_LABELS[condition]}</span>}
      <span className="sr-only">{`${stars} de 5 estrellas`}</span>
    </span>
  );
}

/** Selector de 5 estrellas para el formulario de publicación. */
export function StarRatingInput({
  value,
  onChange,
  id,
}: {
  value: ListingCondition | null;
  onChange: (condition: ListingCondition) => void;
  id?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const selected = value ? CONDITION_STARS[value] : 0;
  const shown = hover ?? selected;

  return (
    <div id={id}>
      <div
        role="radiogroup"
        aria-label="Estado del artículo"
        className="flex items-center gap-1"
        onMouseLeave={() => setHover(null)}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const condition = CONDITION_BY_STARS[n];
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected === n}
              aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}: ${CONDITION_LABELS[condition]}`}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(null)}
              onClick={() => onChange(condition)}
              className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              <Star
                className={cn(
                  "h-7 w-7 transition-colors",
                  n <= shown ? "fill-amber-400 text-amber-400" : "text-neutral-600"
                )}
              />
            </button>
          );
        })}
      </div>
      <p className="mt-1 h-5 text-sm text-neutral-400">
        {shown ? CONDITION_LABELS[CONDITION_BY_STARS[shown]] : "Elige de 1 (malo) a 5 (nuevo)"}
      </p>
    </div>
  );
}
