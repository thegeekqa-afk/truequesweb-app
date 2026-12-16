import { Link } from "react-router-dom";
import { ArrowLeftRight } from "lucide-react";
import { ListingImage } from "@/components/ListingImage";
import { cn } from "@/lib/utils";
import type { MatchListing } from "@/types";

/** Miniaturas superpuestas de los dos artículos de un match. */
export function MatchThumbs({ match, className }: { match: { myListing: MatchListing | null; theirListing: MatchListing | null }; className?: string }) {
  return (
    <span className={cn("relative block h-12 w-16 shrink-0", className)} aria-hidden>
      <span className="absolute left-0 top-0 h-10 w-10 overflow-hidden rounded-lg border-2 border-ink-800">
        <ListingImage src={match.theirListing?.imageUrl} alt="" iconClassName="h-4 w-4" />
      </span>
      <span className="absolute bottom-0 right-0 h-10 w-10 overflow-hidden rounded-lg border-2 border-ink-800">
        <ListingImage src={match.myListing?.imageUrl} alt="" iconClassName="h-4 w-4" />
      </span>
    </span>
  );
}

/** "Su artículo ↔ tu artículo" en texto, para la lista de matches. */
export function matchItemsText(match: { myListing: MatchListing | null; theirListing: MatchListing | null }) {
  const theirs = match.theirListing?.title;
  const mine = match.myListing?.title;
  if (theirs && mine) return `${theirs} ↔ ${mine}`;
  return theirs ?? mine ?? null;
}

function ItemLink({ listing, label }: { listing: MatchListing | null; label: string }) {
  const content = (
    <>
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/10">
        <ListingImage src={listing?.imageUrl} alt={listing?.title ?? label} iconClassName="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-wide text-neutral-500">{label}</span>
        <span className="line-clamp-2 text-sm font-medium text-neutral-100">
          {listing?.title ?? "Artículo eliminado"}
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

/** Banner del chat con los artículos por los que hicieron match. */
export function MatchItemsBanner({ match }: { match: { myListing: MatchListing | null; theirListing: MatchListing | null } }) {
  return (
    <div className="mb-4 rounded-2xl border border-brand-400/20 bg-brand-400/5 p-2">
      <p className="px-2 pt-1 text-xs text-brand-200">Hicieron match por estos artículos</p>
      <div className="mt-1 flex items-center gap-1">
        <ItemLink listing={match.theirListing} label="Su artículo" />
        <ArrowLeftRight className="h-4 w-4 shrink-0 text-brand-300" />
        <ItemLink listing={match.myListing} label="Tu artículo" />
      </div>
    </div>
  );
}
