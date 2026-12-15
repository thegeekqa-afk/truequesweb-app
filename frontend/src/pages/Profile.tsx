import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Leaf, Heart, MessagesSquare } from "lucide-react";
import { api } from "@/lib/apiClient";
import { useAuth } from "@/lib/authContext";
import { ListingCard } from "@/components/ListingCard";
import { PointsBadge } from "@/components/PointsBadge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ImpactSummary, Listing, Offer, PointsLedgerEntry } from "@/types";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const KIND_LABEL: Record<Offer["kind"], string> = {
  DIRECT: "Directo",
  POINTS: "Puntos",
  HYBRID: "Híbrido",
};

const STATUS_LABEL: Record<Offer["status"], string> = {
  PENDING: "Pendiente",
  ACCEPTED: "Aceptada",
  REJECTED: "Rechazada",
};

function OfferSummary({ offer }: { offer: Offer }) {
  if (offer.kind === "POINTS") return <span>Canje por {offer.pointsAmount} puntos</span>;
  if (offer.kind === "HYBRID") {
    return (
      <span>
        Ofrece {offer.counterListing?.title ?? "una publicación"}
        {offer.moneyAmountCents ? ` + $${(offer.moneyAmountCents / 100).toFixed(2)} (simulado)` : ""}
      </span>
    );
  }
  return <span>{offer.counterListing ? `Ofrece ${offer.counterListing.title}` : offer.message}</span>;
}

export function Profile() {
  const { user, refreshUser } = useAuth();
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [offers, setOffers] = useState<{ sent: Offer[]; received: Offer[] } | null>(null);
  const [ledger, setLedger] = useState<PointsLedgerEntry[]>([]);
  const [impact, setImpact] = useState<ImpactSummary | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function refreshOffers() {
    api.get<{ sent: Offer[]; received: Offer[] }>("/offers").then(setOffers);
  }

  useEffect(() => {
    if (!user) return;
    api.get<{ items: Listing[] }>("/listings?page=1").then((res) => {
      setMyListings(res.items.filter((l) => l.owner.id === user.id));
    });
    refreshOffers();
    api.get<PointsLedgerEntry[]>("/points/ledger").then(setLedger);
    api.get<ImpactSummary>("/impact").then(setImpact);
  }, [user]);

  async function handleAccept(offerId: string) {
    setActionError(null);
    try {
      await api.post(`/offers/${offerId}/accept`);
      refreshOffers();
      refreshUser();
    } catch {
      setActionError("No se pudo aceptar la oferta (puede que el remitente ya no tenga puntos suficientes).");
    }
  }

  async function handleReject(offerId: string) {
    await api.post(`/offers/${offerId}/reject`).catch(() => {});
    refreshOffers();
  }

  async function handleReleaseEscrow(offerId: string) {
    await api.post(`/offers/${offerId}/release-escrow`).catch(() => {});
    refreshOffers();
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-semibold text-white">Hola, {user.name}</h1>
          <p className="text-neutral-400">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <PointsBadge balance={user.pointsBalance} />
          <Link to="/deseos">
            <Button variant="outline" size="sm">
              <Heart className="h-4 w-4" /> Mis deseos
            </Button>
          </Link>
          <Link to="/matches">
            <Button variant="outline" size="sm">
              <MessagesSquare className="h-4 w-4" /> Matches
            </Button>
          </Link>
        </div>
      </motion.div>

      {impact && (
        <section className="mt-8 rounded-2xl border border-lime-400/20 bg-lime-400/5 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-400/15 text-lime-300">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="font-medium text-white">Tu impacto ambiental</p>
              <p className="text-sm text-neutral-400">
                Has evitado aproximadamente <strong className="text-lime-300">{impact.totalCo2Kg} kg de CO₂</strong> al
                reutilizar {impact.itemsTraded} {impact.itemsTraded === 1 ? "objeto" : "objetos"} en vez de comprarlos
                nuevos. (Estimación ilustrativa.)
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-medium text-white">Mis publicaciones</h2>
        {myListings.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-400">
            Aún no tienes publicaciones.{" "}
            <Link to="/publicar" className="text-brand-300 hover:underline">
              Crea la primera
            </Link>
            .
          </p>
        ) : (
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {myListings.map((l) => (
              <motion.div key={l.id} variants={item}>
                <ListingCard listing={l} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {actionError && <p className="mt-6 text-sm text-red-400">{actionError}</p>}

      <section className="mt-10 grid gap-8 sm:grid-cols-2">
        <div>
          <h2 className="text-lg font-medium text-white">Propuestas recibidas</h2>
          <ul className="mt-3 space-y-3">
            {offers?.received.map((o) => (
              <li key={o.id} className="rounded-xl border border-white/10 bg-ink-800/60 p-3 text-sm">
                <p className="font-medium text-neutral-200">{o.listing.title}</p>
                <p className="text-neutral-400">
                  {o.sender?.name} · {KIND_LABEL[o.kind]}
                </p>
                <p className="mt-1 text-neutral-400">
                  <OfferSummary offer={o} />
                </p>
                {o.status === "PENDING" ? (
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => handleAccept(o.id)}>
                      Aceptar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleReject(o.id)}>
                      Rechazar
                    </Button>
                  </div>
                ) : (
                  <span
                    className={cn(
                      "mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                      o.status === "ACCEPTED"
                        ? "bg-lime-400/10 text-lime-300"
                        : "bg-red-500/10 text-red-400"
                    )}
                  >
                    {STATUS_LABEL[o.status]}
                  </span>
                )}
              </li>
            ))}
            {offers && offers.received.length === 0 && (
              <p className="text-sm text-neutral-500">Sin propuestas todavía.</p>
            )}
          </ul>
        </div>
        <div>
          <h2 className="text-lg font-medium text-white">Propuestas enviadas</h2>
          <ul className="mt-3 space-y-3">
            {offers?.sent.map((o) => (
              <li key={o.id} className="rounded-xl border border-white/10 bg-ink-800/60 p-3 text-sm">
                <p className="font-medium text-neutral-200">{o.listing.title}</p>
                <p className="text-neutral-400">
                  {KIND_LABEL[o.kind]} · <OfferSummary offer={o} />
                </p>
                <span
                  className={cn(
                    "mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                    o.status === "ACCEPTED"
                      ? "bg-lime-400/10 text-lime-300"
                      : o.status === "REJECTED"
                        ? "bg-red-500/10 text-red-400"
                        : "bg-brand-400/10 text-brand-300"
                  )}
                >
                  {STATUS_LABEL[o.status]}
                </span>
                {o.kind === "HYBRID" && o.status === "ACCEPTED" && o.escrowStatus === "HELD" && (
                  <div className="mt-2">
                    <Button size="sm" onClick={() => handleReleaseEscrow(o.id)}>
                      Confirmar recepción y liberar pago (simulado)
                    </Button>
                  </div>
                )}
                {o.kind === "HYBRID" && o.escrowStatus === "RELEASED" && (
                  <p className="mt-1 text-xs text-lime-300">Pago liberado (simulado)</p>
                )}
              </li>
            ))}
            {offers && offers.sent.length === 0 && (
              <p className="text-sm text-neutral-500">Aún no propones ningún trueque.</p>
            )}
          </ul>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-medium text-white">Historial de puntos</h2>
        <ul className="mt-3 space-y-2">
          {ledger.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-ink-800/60 px-4 py-2 text-sm"
            >
              <span className="text-neutral-300">{entry.reason}</span>
              <span className={cn("font-semibold", entry.amount >= 0 ? "text-lime-300" : "text-red-400")}>
                {entry.amount >= 0 ? "+" : ""}
                {entry.amount}
              </span>
            </li>
          ))}
          {ledger.length === 0 && <p className="text-sm text-neutral-500">Sin movimientos todavía.</p>}
        </ul>
      </section>
    </div>
  );
}
