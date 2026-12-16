import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Clock, Coins } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { PointsBadge } from "@/components/PointsBadge";
import { CountryFlag } from "@/components/CountryFlag";
import { ListingImage } from "@/components/ListingImage";
import { MatchCelebration, type CelebrationMatch } from "@/components/MatchCelebration";
import { ConditionStars } from "@/components/StarRating";
import { PublishedAt } from "@/components/PublishedAt";
import { api, ApiError } from "@/lib/apiClient";
import { useAuth } from "@/lib/authContext";
import { cn, listingPlace } from "@/lib/utils";
import type { LikeResponse, Listing, OfferKind } from "@/types";

export function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [mode, setMode] = useState<OfferKind>("DIRECT");
  const [message, setMessage] = useState("");
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [counterListingId, setCounterListingId] = useState("");
  const [moneyAmount, setMoneyAmount] = useState(0);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [liked, setLiked] = useState(false);
  const [matched, setMatched] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationMatch | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .get<Listing>(`/listings/${id}`)
      .then(setListing)
      .catch(() => setNotFound(true));
  }, [id]);

  useEffect(() => {
    if (!user || (mode !== "DIRECT" && mode !== "HYBRID")) return;
    api.get<{ items: Listing[] }>("/listings?page=1").then((res) => {
      setMyListings(res.items.filter((l) => l.owner.id === user.id && l.status === "ACTIVE"));
    });
  }, [user, mode]);

  if (notFound) {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-center text-neutral-500">Publicación no encontrada.</p>;
  }
  if (!listing) return null;

  const isOwner = user?.id === listing.owner.id;
  const cover = listing.images[0]?.url;
  const availableModes = (["DIRECT", "POINTS", "HYBRID"] as const).filter((m) =>
    m === "DIRECT" ? listing.allowDirectTrade : m === "POINTS" ? listing.allowPoints : listing.allowHybrid
  );

  async function handleLike() {
    if (!user || !listing) return;
    try {
      const res = await api.post<LikeResponse>("/likes", { listingId: listing.id });
      setLiked(res.liked);
      setMatched(res.matched);
      if (res.newMatch && res.match) setCelebration(res.match);
    } catch {
      // ignore
    }
  }

  async function handleOffer() {
    if (!id || !listing) return;
    setError(null);
    try {
      await api.post(`/listings/${id}/offers`, {
        message: message || "Propuesta de trueque",
        kind: mode,
        counterListingId:
          mode === "DIRECT" || mode === "HYBRID" ? counterListingId || undefined : undefined,
        pointsAmount: mode === "POINTS" ? listing.pointsValue : undefined,
        moneyAmountCents: mode === "HYBRID" ? Math.round(moneyAmount * 100) : undefined,
      });
      setSent(true);
      setMessage("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar la propuesta");
    }
  }

  const canSubmit =
    mode === "DIRECT"
      ? message.trim().length > 0
      : mode === "POINTS"
        ? !!user && user.pointsBalance >= (listing.pointsValue ?? 0)
        : !!counterListingId;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-4xl px-4 py-10"
    >
      <MatchCelebration match={celebration} onClose={() => setCelebration(null)} />
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-ink-700">
        <ListingImage src={cover} alt={listing.title} iconClassName="h-12 w-12" />
        {!isOwner && user && (
          <button
            onClick={handleLike}
            className={cn(
              "absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-sm transition-colors",
              liked ? "bg-pink-500 text-white" : "bg-black/40 text-white hover:bg-black/60"
            )}
            aria-label="Me gusta"
          >
            <Heart className={cn("h-5 w-5", liked && "fill-current")} />
          </button>
        )}
      </div>

      {matched && (
        <div className="mt-4 rounded-xl border border-lime-400/30 bg-lime-400/10 p-4 text-center text-lime-300">
          ¡Es un match! Ya pueden chatear en{" "}
          <Link to="/matches" className="underline">
            Matches
          </Link>
          .
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            <Badge>{listing.category.name}</Badge>
            {listing.listingType === "SERVICE" && (
              <Badge className="border-lime-400/30 bg-lime-400/10 text-lime-300">
                <Clock className="mr-1 h-3 w-3" />
                {listing.durationMinutes} min
              </Badge>
            )}
            {listing.pointsValue && (
              <Badge className="border-lime-400/30 bg-lime-400/10 text-lime-300">
                <Coins className="mr-1 h-3 w-3" />
                {listing.pointsValue} pts
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-semibold text-white">{listing.title}</h1>
          <div className="mt-1 flex items-center gap-3 text-sm text-neutral-400">
            {listing.listingType === "SERVICE" ? (
              <span>Servicio</span>
            ) : (
              <ConditionStars condition={listing.condition} />
            )}
            <span className="flex items-center gap-1.5">
              <CountryFlag country={listingPlace(listing).country} />
              {listingPlace(listing).city}, {listingPlace(listing).country}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="font-medium text-neutral-100">Descripción</h2>
          <p className="mt-1 whitespace-pre-line text-neutral-400">{listing.description}</p>
        </div>
        <div>
          <h2 className="font-medium text-neutral-100">Qué busco a cambio</h2>
          <p className="mt-1 whitespace-pre-line text-neutral-400">{listing.wantedExchange}</p>
        </div>
      </div>

      <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-500">
        <span>
          Publicado por <span className="font-medium text-neutral-300">{listing.owner.name}</span>
        </span>
        <PublishedAt iso={listing.createdAt} prefix="el" />
      </p>

      {!isOwner && availableModes.length > 0 && (
        <div className="mt-8 rounded-2xl border border-white/10 bg-ink-800/60 p-6 backdrop-blur-sm">
          <h2 className="font-medium text-white">Proponer un trueque</h2>
          {!user ? (
            <p className="mt-2 text-sm text-neutral-400">
              <Link to="/login" className="text-brand-300 hover:underline">
                Inicia sesión
              </Link>{" "}
              para proponer un trueque por esta publicación.
            </p>
          ) : sent ? (
            <p className="mt-2 text-sm text-lime-300">¡Tu propuesta fue enviada!</p>
          ) : (
            <div className="mt-3 space-y-4">
              {availableModes.length > 1 && (
                <div className="flex gap-2">
                  {availableModes.map((m) => (
                    <Button
                      key={m}
                      type="button"
                      size="sm"
                      variant={mode === m ? "default" : "outline"}
                      onClick={() => setMode(m)}
                    >
                      {m === "DIRECT" ? "Directo" : m === "POINTS" ? "Puntos" : "Híbrido"}
                    </Button>
                  ))}
                </div>
              )}

              {mode === "POINTS" && (
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
                  <span className="text-neutral-300">
                    Costo: <strong className="text-lime-300">{listing.pointsValue} pts</strong>
                  </span>
                  <span className="text-neutral-400">
                    Tu saldo: <PointsBadge balance={user.pointsBalance} />
                  </span>
                </div>
              )}

              {(mode === "DIRECT" || mode === "HYBRID") && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-neutral-300">
                    {mode === "HYBRID"
                      ? "Elige una publicación tuya para ofrecer (obligatorio)"
                      : "Ofrece una publicación tuya (opcional)"}
                  </label>
                  <Select value={counterListingId} onChange={(e) => setCounterListingId(e.target.value)}>
                    <option value="">— Ninguna —</option>
                    {myListings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              {mode === "HYBRID" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-neutral-300">
                    Monto adicional (simulado, en USD)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    value={moneyAmount}
                    onChange={(e) => setMoneyAmount(Number(e.target.value))}
                  />
                </div>
              )}

              <Textarea
                placeholder="Describe tu propuesta..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              {error && <p className="text-sm text-red-400">{error}</p>}
              <Button onClick={handleOffer} disabled={!canSubmit}>
                Enviar propuesta
              </Button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
