import { Link } from "react-router-dom";
import { ArrowLeftRight, Coins, Handshake } from "lucide-react";
import { ListingImage } from "@/components/ListingImage";
import { PublishedAt } from "@/components/PublishedAt";
import { cn } from "@/lib/utils";
import type { MatchListing } from "@/types";

type MatchItems = {
  myListing: MatchListing | null;
  theirListing: MatchListing | null;
  /** Fecha del trueque aceptado; null/ausente si el match vino solo de "me gusta". */
  tradedAt?: string | null;
  /** Puntos pagados (canje con puntos): ocupan el lado que no tiene artículo. */
  tradePoints?: number | null;
};

const pointsLabel = (points: number) => `${points.toLocaleString("es-ES")} puntos`;

function PointsTile({ points, className }: { points: number; className?: string }) {
  return (
    <span
      className={cn("flex h-full w-full flex-col items-center justify-center bg-lime-400/10 text-lime-300", className)}
      title={pointsLabel(points)}
    >
      <Coins className="h-4 w-4" aria-hidden />
    </span>
  );
}

/** Miniaturas superpuestas de los dos lados de un match (artículo o puntos). */
export function MatchThumbs({ match, className }: { match: MatchItems; className?: string }) {
  const side = (listing: MatchListing | null) =>
    !listing && match.tradePoints ? (
      <PointsTile points={match.tradePoints} />
    ) : (
      <ListingImage src={listing?.imageUrl} alt="" iconClassName="h-4 w-4" />
    );
  return (
    <span className={cn("relative block h-12 w-16 shrink-0", className)} aria-hidden>
      <span className="absolute left-0 top-0 h-10 w-10 overflow-hidden rounded-lg border-2 border-ink-800">
        {side(match.theirListing)}
      </span>
      <span className="absolute bottom-0 right-0 h-10 w-10 overflow-hidden rounded-lg border-2 border-ink-800">
        {side(match.myListing)}
      </span>
    </span>
  );
}

/** "Su artículo ↔ tu artículo" en texto, para la lista de matches. */
export function matchItemsText(match: MatchItems) {
  const name = (listing: MatchListing | null) =>
    listing?.title ?? (match.tradePoints ? pointsLabel(match.tradePoints) : undefined);
  const theirs = name(match.theirListing);
  const mine = name(match.myListing);
  if (theirs && mine) return `${theirs} ↔ ${mine}`;
  return theirs ?? mine ?? null;
}

function ItemLink({ listing, label, points }: { listing: MatchListing | null; label: string; points?: number | null }) {
  const isPoints = !listing && !!points;
  const content = (
    <>
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10">
        {isPoints ? (
          <PointsTile points={points} />
        ) : (
          <ListingImage src={listing?.imageUrl} alt={listing?.title ?? label} iconClassName="h-5 w-5" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-wide text-neutral-500">{label}</span>
        <span className="line-clamp-2 text-sm font-medium text-neutral-100">
          {isPoints ? pointsLabel(points) : (listing?.title ?? "Artículo eliminado")}
        </span>
      </span>
    </>
  );
  const cls = "flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 transition-colors";
  return listing ? (
    <Link to={`/catalogo/${listing.id}`} className={cn(cls, "hover:bg-white/[0.04]")}>
      {content}
    </Link>
  ) : (
    <div className={cls}>{content}</div>
  );
}

/** Etiqueta "Trueque · 16 dic 2026, 10:35" para la lista de matches. */
export function TradeBadge({ tradedAt, className }: { tradedAt: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-lime-400/10 px-2 py-0.5 text-xs font-medium text-lime-300",
        className
      )}
    >
      <Handshake className="h-3.5 w-3.5" aria-hidden />
      Trueque
      <PublishedAt iso={tradedAt} label="Trueque aceptado el" className="[&>svg]:hidden" />
    </span>
  );
}

/** Banner del chat con los artículos del match (y la fecha, si ya hubo trueque). */
export function MatchItemsBanner({ match }: { match: MatchItems }) {
  const traded = !!match.tradedAt;
  return (
    <div
      className={cn(
        "mb-4 rounded-2xl border p-2",
        traded ? "border-lime-400/25 bg-lime-400/5" : "border-brand-400/20 bg-brand-400/5"
      )}
    >
      {traded ? (
        <p className="flex flex-wrap items-center gap-x-1.5 px-2 pt-1 text-xs text-lime-300">
          <Handshake className="h-3.5 w-3.5" aria-hidden />
          Trueque aceptado el
          <PublishedAt iso={match.tradedAt!} label="Trueque aceptado el" className="font-medium [&>svg]:hidden" />
          · coordinen aquí la entrega
        </p>
      ) : (
        <p className="px-2 pt-1 text-xs text-brand-200">Hicieron match por estos artículos</p>
      )}
      <div className="mt-1 flex items-center gap-1">
        <ItemLink listing={match.theirListing} label={traded ? "Recibes" : "Su artículo"} points={match.tradePoints} />
        <ArrowLeftRight className="h-4 w-4 shrink-0 text-brand-300" />
        <ItemLink listing={match.myListing} label={traded ? "Entregas" : "Tu artículo"} points={match.tradePoints} />
      </div>
    </div>
  );
}
