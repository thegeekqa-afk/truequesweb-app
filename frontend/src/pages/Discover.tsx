import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { Heart, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountryFlag } from "@/components/CountryFlag";
import { ListingImage } from "@/components/ListingImage";
import { MatchCelebration, type CelebrationMatch } from "@/components/MatchCelebration";
import { ConditionStars } from "@/components/StarRating";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/lib/authContext";
import { listingPlace } from "@/lib/utils";
import type { LikeResponse, Listing } from "@/types";

export function Discover() {
  const { user } = useAuth();
  const country = user?.city?.country;
  const [deck, setDeck] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [matchToast, setMatchToast] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CelebrationMatch | null>(null);
  const controls = useAnimation();

  useEffect(() => {
    api
      .get<Listing[]>("/discover")
      .then(setDeck)
      .finally(() => setLoading(false));
  }, []);

  const current = deck[0];

  async function handleSwipe(direction: "like" | "pass") {
    if (!current) return;
    await controls.start({
      x: direction === "like" ? 400 : -400,
      opacity: 0,
      rotate: direction === "like" ? 15 : -15,
      transition: { duration: 0.25 },
    });

    if (direction === "like") {
      try {
        const res = await api.post<LikeResponse>("/likes", { listingId: current.id });
        if (res.newMatch && res.match) {
          setCelebration(res.match);
        } else if (res.matched) {
          setMatchToast("Ya tenías un match con esta persona. Puedes chatear desde Matches.");
        }
      } catch {
        // ignore
      }
    }

    setDeck((prev) => prev.slice(1));
    controls.set({ x: 0, opacity: 1, rotate: 0 });
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center px-4 py-14">
      <MatchCelebration match={celebration} onClose={() => setCelebration(null)} />
      <h1 className="text-2xl font-semibold text-white">Descubrir</h1>
      <p className="mt-1 text-center text-neutral-400">
        Desliza o usa los botones. Si ambos se dan "me gusta" mutuo, se abre el chat.
      </p>
      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-neutral-300" data-testid="discover-country">
        {country ? (
          <>
            <CountryFlag country={country} /> Publicaciones de {country}
          </>
        ) : (
          <>Publicaciones de todos los países (no tienes ciudad registrada)</>
        )}
      </p>

      <AnimatePresence>
        {matchToast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 w-full rounded-xl border border-lime-400/30 bg-lime-400/10 p-3 text-center text-sm text-lime-300"
          >
            {matchToast}{" "}
            <Link to="/matches" className="underline">
              Ver matches
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative mt-8 h-[28rem] w-full">
        {loading ? (
          <p className="text-center text-neutral-500">Cargando...</p>
        ) : !current ? (
          <p className="text-center text-neutral-500">
            No hay más publicaciones para mostrar por ahora. Vuelve más tarde.
          </p>
        ) : (
          <motion.div
            key={current.id}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            animate={controls}
            onDragEnd={(_e, info) => {
              if (info.offset.x > 120) handleSwipe("like");
              else if (info.offset.x < -120) handleSwipe("pass");
              else controls.start({ x: 0 });
            }}
            className="absolute inset-0 cursor-grab overflow-hidden rounded-2xl border border-white/10 bg-ink-800 shadow-glow active:cursor-grabbing"
          >
            <div className="aspect-[4/3] w-full bg-ink-700">
              <ListingImage src={current.images[0]?.url} alt={current.title} className="pointer-events-none" />
            </div>
            <div className="p-5">
              <h2 className="text-lg font-semibold text-white">{current.title}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-neutral-400">{current.description}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
                {current.listingType === "SERVICE" ? (
                  <span>Servicio</span>
                ) : (
                  <ConditionStars condition={current.condition} />
                )}
                <span className="flex items-center gap-1.5">
                  <CountryFlag country={listingPlace(current).country} />
                  {listingPlace(current).city}, {listingPlace(current).country}
                  {typeof current.distanceKm === "number" && ` · ${current.distanceKm} km`}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-neutral-400">
                <UserRound className="h-3.5 w-3.5" />
                {current.owner.name}
              </p>
            </div>
          </motion.div>
        )}
      </div>

      {current && (
        <div className="mt-6 flex gap-4">
          <Button variant="outline" size="lg" onClick={() => handleSwipe("pass")}>
            <X className="h-5 w-5" /> Pasar
          </Button>
          <Button size="lg" onClick={() => handleSwipe("like")}>
            <Heart className="h-5 w-5" /> Me gusta
          </Button>
        </div>
      )}
    </div>
  );
}
