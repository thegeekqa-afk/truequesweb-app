import { Link } from "react-router-dom";
import { Coins, MessageSquareText, MessagesSquare } from "lucide-react";
import { ListingImage } from "@/components/ListingImage";
import { PublishedAt } from "@/components/PublishedAt";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Offer, OfferListing } from "@/types";

export const KIND_LABEL: Record<Offer["kind"], string> = {
  DIRECT: "Trueque directo",
  POINTS: "Canje con puntos",
  HYBRID: "Híbrido (retirado)",
};

export const STATUS_LABEL: Record<Offer["status"], string> = {
  PENDING: "Pendiente",
  ACCEPTED: "Aceptada",
  REJECTED: "Rechazada",
};

function StatusPill({ status }: { status: Offer["status"] }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-xs font-medium",
        status === "ACCEPTED"
          ? "bg-lime-400/10 text-lime-300"
          : status === "REJECTED"
            ? "bg-red-500/10 text-red-400"
            : "bg-brand-400/10 text-brand-300"
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Miniatura de 64px: la foto de una publicación, o un ícono si la propuesta no ofrece ninguna. */
function Thumbnail({ listing, offer }: { listing: OfferListing | null; offer: Offer }) {
  const box = "h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10";
  if (listing) {
    return (
      <Link to={`/catalogo/${listing.id}`} className={box} title={`Ver ${listing.title}`}>
        <ListingImage src={listing.images?.[0]?.url} alt={`Foto de ${listing.title}`} iconClassName="h-5 w-5" />
      </Link>
    );
  }
  if (offer.kind === "POINTS") {
    return (
      <div className={cn(box, "flex flex-col items-center justify-center bg-lime-400/10 text-lime-300")}>
        <Coins className="h-5 w-5" aria-hidden />
        <span className="text-[11px] font-semibold">{offer.pointsAmount} pts</span>
      </div>
    );
  }
  return (
    <div className={cn(box, "flex items-center justify-center bg-white/[0.03] text-neutral-500")}>
      <MessageSquareText className="h-5 w-5" aria-label="Solo mensaje" />
    </div>
  );
}

function offerText(offer: Offer) {
  if (offer.kind === "POINTS") return `${offer.pointsAmount} puntos`;
  return offer.counterListing?.title ?? "Sin publicación a cambio";
}

/**
 * Propuesta en el perfil. En las recibidas la miniatura es lo que me ofrecen;
 * en las enviadas, la publicación que pedí.
 */
export function OfferCard({
  offer,
  direction,
  onAccept,
  onReject,
}: {
  offer: Offer;
  direction: "received" | "sent";
  onAccept?: (id: string) => void;
  onReject?: (id: string) => void;
}) {
  const received = direction === "received";
  const thumbListing = received ? offer.counterListing : offer.listing;

  return (
    <li className="flex gap-4 rounded-2xl border border-white/10 bg-ink-800/60 p-4 text-sm" data-testid="offer-card">
      <Thumbnail listing={thumbListing} offer={offer} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <p className="font-medium text-neutral-100">
            {received ? (
              <>
                {offer.sender?.name ?? "Alguien"} ofrece <span className="text-brand-200">{offerText(offer)}</span>
              </>
            ) : (
              <>
                Pediste <span className="text-brand-200">{offer.listing.title}</span>
                {offer.listing.owner && (
                  <>
                    {" "}
                    a <span data-testid="offer-owner">{offer.listing.owner.name}</span>
                  </>
                )}
              </>
            )}
          </p>
          <PublishedAt
            iso={offer.createdAt}
            label={received ? "Recibida el" : "Enviada el"}
            className="shrink-0 text-xs text-neutral-500"
          />
        </div>
        <p className="mt-0.5 text-neutral-400">
          {received ? (
            <>
              Por tu publicación{" "}
              <Link to={`/catalogo/${offer.listing.id}`} className="text-neutral-300 hover:underline">
                {offer.listing.title}
              </Link>
            </>
          ) : (
            <>A cambio de: {offerText(offer)}</>
          )}{" "}
          · {KIND_LABEL[offer.kind]}
        </p>
        {offer.message && <p className="mt-2 line-clamp-3 text-neutral-300">“{offer.message}”</p>}

        <div className="mt-3">
          {received && offer.status === "PENDING" && onAccept && onReject ? (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => onAccept(offer.id)}>
                Aceptar
              </Button>
              <Button size="sm" variant="outline" onClick={() => onReject(offer.id)}>
                Rechazar
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={offer.status} />
              {offer.status === "ACCEPTED" && offer.match && (
                <Link
                  to={`/matches/${offer.match.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-300 hover:underline"
                >
                  <MessagesSquare className="h-3.5 w-3.5" /> Ir al chat del trueque
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
