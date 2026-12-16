import { CalendarClock } from "lucide-react";
import { cn, formatPublishedAt } from "@/lib/utils";

/** Fecha y hora (de publicación, por defecto), con <time> legible por máquinas. */
export function PublishedAt({
  iso,
  className,
  prefix,
  label = "Publicado el",
}: {
  iso: string;
  className?: string;
  prefix?: string;
  /** Texto del tooltip antes de la fecha. */
  label?: string;
}) {
  const text = formatPublishedAt(iso);
  if (!text) return null;
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden />
      <time dateTime={iso} title={`${label} ${text}`}>
        {prefix ? `${prefix} ${text}` : text}
      </time>
    </span>
  );
}
