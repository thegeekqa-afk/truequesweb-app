import { Link } from "react-router-dom";
import { Clock, Coins, UserRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CountryFlag } from "@/components/CountryFlag";
import { ListingImage } from "@/components/ListingImage";
import { ConditionStars } from "@/components/StarRating";
import { PublishedAt } from "@/components/PublishedAt";
import { listingPlace } from "@/lib/utils";
import type { Listing } from "@/types";

export function ListingCard({ listing }: { listing: Listing }) {
  const place = listingPlace(listing);

  return (
    <Link to={`/catalogo/${listing.id}`} className="group block">
      <Card className="h-full overflow-hidden transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-brand-400/40 group-hover:shadow-glow">
        <div className="aspect-[4/3] w-full overflow-hidden bg-ink-700">
          <ListingImage
            src={listing.images[0]?.url}
            alt={listing.title}
            className="transition-transform duration-500 group-hover:scale-110"
          />
        </div>
        <CardContent>
          <div className="mb-2 flex flex-wrap gap-1.5">
            <Badge>{listing.category.name}</Badge>
            {listing.listingType === "SERVICE" && listing.durationMinutes && (
              <Badge className="border-lime-400/30 bg-lime-400/10 text-lime-300">
                <Clock className="mr-1 h-3 w-3" />
                {listing.durationMinutes} min
              </Badge>
            )}
            {listing.allowPoints && listing.pointsValue && (
              <Badge className="border-lime-400/30 bg-lime-400/10 text-lime-300">
                <Coins className="mr-1 h-3 w-3" />
                {listing.pointsValue} pts
              </Badge>
            )}
          </div>
          <h3 className="line-clamp-1 font-semibold text-neutral-100 transition-colors group-hover:text-brand-200">
            {listing.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-neutral-400">{listing.description}</p>

          <div className="mt-3 flex items-center justify-between gap-2 text-xs text-neutral-500">
            {listing.listingType === "SERVICE" ? (
              <span>Servicio</span>
            ) : (
              <ConditionStars condition={listing.condition} />
            )}
            <span className="flex min-w-0 items-center gap-1.5">
              <CountryFlag country={place.country} />
              <span className="truncate">
                {place.city}
                {typeof listing.distanceKm === "number" && ` · ${listing.distanceKm} km`}
              </span>
            </span>
          </div>
          <div className="mt-2 space-y-1 border-t border-white/5 pt-2 text-xs text-neutral-400">
            <p className="flex min-w-0 items-center gap-1.5">
              <UserRound className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{listing.owner.name}</span>
            </p>
            <PublishedAt iso={listing.createdAt} className="gap-1.5 text-neutral-500" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
