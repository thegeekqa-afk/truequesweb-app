import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MatchThumbs, TradeBadge, matchItemsText } from "@/components/MatchItems";
import { api } from "@/lib/apiClient";
import type { MatchSummary } from "@/types";

export function Matches() {
  const [matches, setMatches] = useState<MatchSummary[]>([]);

  useEffect(() => {
    api.get<MatchSummary[]>("/matches").then(setMatches);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-xl px-4 py-14"
    >
      <h1 className="text-2xl font-semibold text-white">Matches</h1>
      <p className="mt-1 text-neutral-400">
        El chat se habilita cuando ambos se dan "me gusta" en el inventario del otro o cuando se acepta una
        propuesta de trueque.
      </p>

      <ul className="mt-6 space-y-3">
        {matches.map((m) => (
          <li key={m.id}>
            <Link
              to={`/matches/${m.id}`}
              data-testid="match-item"
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink-800/60 p-4 transition-colors hover:border-brand-400/40"
            >
              <MatchThumbs match={m} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="font-medium text-neutral-100">{m.otherUser.name}</p>
                  {m.tradedAt && <TradeBadge tradedAt={m.tradedAt} />}
                </div>
                {matchItemsText(m) && (
                  <p className="line-clamp-1 text-xs text-brand-200">{matchItemsText(m)}</p>
                )}
                <p className="line-clamp-1 text-sm text-neutral-400">
                  {m.lastMessage?.content ?? "Todavía no hay mensajes"}
                </p>
              </div>
            </Link>
          </li>
        ))}
        {matches.length === 0 && (
          <p className="text-sm text-neutral-500">
            Aún no tienes matches. Ve a{" "}
            <Link to="/descubrir" className="text-brand-300 hover:underline">
              Descubrir
            </Link>{" "}
            para encontrar algunos.
          </p>
        )}
      </ul>
    </motion.div>
  );
}
