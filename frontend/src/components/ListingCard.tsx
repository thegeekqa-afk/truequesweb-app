import { Link } from "react-router-dom";
import { MapPin, ImageOff, Clock, Coins } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CONDITION_LABELS } from "@/lib/utils";
import type { Listing } from "@/types";

export function ListingCard({ listing }: { listing: Listing }) {
  const cover = listing.images[0]?.url;

  return (
    <Link to={`/catalogo/${listing.id}`} className="group block">
      <Card className="h-full overflow-hidden transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-brand-400/40 group-hover:shadow-glow">
        <div className="aspect-[4/3] w-full overflow-hidden bg-ink-700">
          {cover ? (
            <img
              src={cover}
              alt={listing.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-neutral-600">
              <ImageOff className="h-8 w-8" />
            </div>
          )}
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
          <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
            <span>{listing.listingType === "SERVICE" ? "Servicio" : CONDITION_LABELS[listing.condition]}</span>
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {listing.city.name}
              {typeof listing.distanceKm === "number" && ` · ${listing.distanceKm} km`}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
