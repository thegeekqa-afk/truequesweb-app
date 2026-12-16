import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, Clock, Coins, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { PointsBadge } from "@/components/PointsBadge";
import { CountryFlag } from "@/components/CountryFlag";
import { ListingImage } from "@/components/ListingImage";
import { MatchCelebration, type CelebrationMatch } from "@/components/MatchCelebration";
import { ConditionStars } from "@/components/StarRating";
import { PublishedAt } from "@/components/PublishedAt";
import { api, ApiError } from "@/lib/apiClient";
import { useAuth } from "@/lib/authContext";
import { cn, listingPlace } from "@/lib/utils";
import type { LikedListing, LikeResponse, Listing, MyListingsResponse, OfferKind } from "@/types";

export function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [mode, setMode] = useState<OfferKind>("DIRECT");
  const [message, setMessage] = useState("");
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [counterListingId, setCounterListingId] = useState("");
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

  // Si la publicación solo acepta puntos, la propuesta arranca en ese modo.
  useEffect(() => {
    if (listing && !listing.allowDirectTrade && listing.allowPoints) setMode("POINTS");
  }, [listing]);

  // El corazón aparece marcado si ya le diste "me gusta".
  useEffect(() => {
    if (!user || !id) return;
    api
      .get<LikedListing[]>("/likes")
      .then((list) => setLiked(list.some((l) => l.id === id)))
      .catch(() => {});
  }, [user, id]);

  useEffect(() => {
    if (!user || mode !== "DIRECT") return;
    api.get<MyListingsResponse>("/me/listings").then((res) => {
      setMyListings(res.items.filter((l) => l.status === "ACTIVE"));
    });
  }, [user, mode]);

  if (notFound) {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-center text-neutral-500">Publicación no encontrada.</p>;
  }
  if (!listing) return null;

  const isOwner = user?.id === listing.owner.id;
  const cover = listing.images[0]?.url;
  const availableModes = (["DIRECT", "POINTS"] as const).filter((m) =>
    m === "DIRECT" ? listing.allowDirectTrade : listing.allowPoints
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
        counterListingId: mode === "DIRECT" ? counterListingId || undefined : undefined,
        pointsAmount: mode === "POINTS" ? listing.pointsValue : undefined,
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
            aria-label={liked ? "Te gusta" : "Me gusta"}
            aria-pressed={liked}
            title={liked ? "Guardado en Mis deseos › Artículos que me gustaron" : "Me gusta"}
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
          {listing.description.trim() ? (
            <p className="mt-1 whitespace-pre-line text-neutral-400">{listing.description}</p>
          ) : (
            <p className="mt-1 italic text-neutral-500">Sin descripción.</p>
          )}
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
            <p className="mt-2 text-sm text-lime-300">
              ¡Tu propuesta fue enviada!
              {mode === "POINTS" && ` Si la aceptan, se descontarán ${listing.pointsValue} pts de tu saldo.`}
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              {availableModes.length > 0 && (
                <div role="radiogroup" aria-label="Cómo quieres pagar" className="grid gap-2 sm:grid-cols-2">
                  {availableModes.map((m) => {
                    const selected = mode === m;
                    const isPoints = m === "POINTS";
                    return (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setMode(m)}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border p-3 text-left text-sm transition-colors",
                          selected
                            ? isPoints
                              ? "border-lime-400/50 bg-lime-400/10"
                              : "border-brand-400/50 bg-brand-400/10"
                            : "border-white/10 hover:bg-white/5"
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                            selected ? "border-transparent bg-white text-ink-950" : "border-white/30"
                          )}
                        >
                          {selected && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span>
                          <span className="block font-medium text-neutral-100">
                            {isPoints ? `Usar mis puntos (${listing.pointsValue} pts)` : "Trueque directo"}
                          </span>
                          <span className="block text-xs text-neutral-400">
                            {isPoints
                              ? `Tienes ${user.pointsBalance} pts disponibles`
                              : "Ofrece una publicación tuya o un mensaje"}
                          </span>
                        </span>
                      </button>
                    );
                  })}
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
              {mode === "POINTS" && (
                <p className="-mt-2 text-xs text-neutral-500" data-testid="points-hint">
                  {user.pointsBalance >= (listing.pointsValue ?? 0)
                    ? `Si el dueño acepta, se descontarán ${listing.pointsValue} pts de tu saldo (te quedarían ${
                        user.pointsBalance - (listing.pointsValue ?? 0)
                      } pts) y pasarán a su perfil.`
                    : `Te faltan ${(listing.pointsValue ?? 0) - user.pointsBalance} puntos para este canje.`}
                </p>
              )}

              {mode === "DIRECT" && (
                <div>
                  <label htmlFor="counterListing" className="mb-1 block text-sm font-medium text-neutral-300">
                    Ofrece una publicación tuya (opcional)
                  </label>
                  <Select
                    id="counterListing"
                    value={counterListingId}
                    onChange={(e) => setCounterListingId(e.target.value)}
                  >
                    <option value="">— Ninguna —</option>
                    {myListings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </Select>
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
