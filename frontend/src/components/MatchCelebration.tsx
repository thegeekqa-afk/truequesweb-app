import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, MessagesSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingImage } from "@/components/ListingImage";
import type { MatchListing } from "@/types";

export type CelebrationMatch = {
  id: string;
  myListing: MatchListing | null;
  theirListing: MatchListing | null;
};

const CONFETTI_COLORS = ["#2dd4bf", "#a3e635", "#fbbf24", "#f472b6", "#60a5fa"];

function Confetti() {
  // Posiciones fijas por índice: cada pieza sale del centro hacia afuera.
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 36 }).map((_, i) => {
        const angle = (i / 36) * Math.PI * 2;
        const distance = 180 + (i % 5) * 45;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 h-2.5 w-1.5 rounded-sm"
            style={{ backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
            animate={{
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance + 120,
              opacity: 0,
              rotate: 360 + i * 25,
              scale: 1,
            }}
            transition={{ duration: 1.6 + (i % 4) * 0.2, ease: "easeOut", delay: 0.15 }}
          />
        );
      })}
    </div>
  );
}

function ItemBubble({ listing, label, from }: { listing: MatchListing | null; label: string; from: "left" | "right" }) {
  return (
    <motion.div
      initial={{ x: from === "left" ? -140 : 140, rotate: from === "left" ? -18 : 18, opacity: 0 }}
      animate={{ x: 0, rotate: from === "left" ? -6 : 6, opacity: 1 }}
      transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.1 }}
      className="flex w-32 flex-col items-center sm:w-36"
    >
      <div className="h-32 w-32 overflow-hidden rounded-2xl border-2 border-white/20 shadow-glow sm:h-36 sm:w-36">
        <ListingImage src={listing?.imageUrl} alt={listing?.title ?? label} />
      </div>
      <p className="mt-2 text-[11px] uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="line-clamp-2 text-center text-sm font-medium text-neutral-100">
        {listing?.title ?? "Artículo"}
      </p>
    </motion.div>
  );
}

/**
 * Pantalla de celebración cuando se crea un match: los dos artículos que lo
 * originaron chocan en el centro, late un corazón y cae confeti.
 */
export function MatchCelebration({
  match,
  onClose,
}: {
  match: CelebrationMatch | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match, onClose]);

  return (
    <AnimatePresence>
      {match && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="¡Es un match!"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/85 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <Confetti />
          <motion.div
            className="relative w-full max-w-md rounded-3xl border border-white/10 bg-ink-800/90 p-6 text-center shadow-glow"
            initial={{ scale: 0.7, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 rounded-full p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
              aria-label="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>

            <motion.h2
              className="text-gradient text-4xl font-bold tracking-tight"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [0.4, 1.15, 1], opacity: 1 }}
              transition={{ duration: 0.6, times: [0, 0.6, 1] }}
            >
              ¡Es un match!
            </motion.h2>
            <p className="mt-1 text-sm text-neutral-400">
              A los dos les interesa lo que tiene el otro.
            </p>

            <div className="relative mt-6 flex items-start justify-center gap-2">
              <ItemBubble listing={match.theirListing} label="Te gustó" from="left" />
              <motion.span
                className="mt-12 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-400 text-ink-950 shadow-glow sm:mt-14"
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.3, 1, 1.15, 1] }}
                transition={{ duration: 1.2, delay: 0.35, times: [0, 0.3, 0.5, 0.75, 1] }}
              >
                <Heart className="h-6 w-6 fill-current" />
              </motion.span>
              <ItemBubble listing={match.myListing} label="Le gustó" from="right" />
            </div>

            <div className="mt-6 flex justify-center gap-3">
              <Button variant="outline" onClick={onClose}>
                Seguir explorando
              </Button>
              <Link to={`/matches/${match.id}`}>
                <Button>
                  <MessagesSquare className="h-4 w-4" />
                  Ir al chat
                </Button>
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
