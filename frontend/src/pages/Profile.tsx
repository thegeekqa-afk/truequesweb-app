import { useCallback, useEffect, useRef, useState, type ComponentType, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, NavLink, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Coins,
  Handshake,
  Heart,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Leaf,
  MailCheck,
  MessagesSquare,
  Package,
  Plus,
  Send,
  UserCog,
} from "lucide-react";
import { api, ApiError } from "@/lib/apiClient";
import { useAuth } from "@/lib/authContext";
import { PointsBadge } from "@/components/PointsBadge";
import { MyListings } from "@/components/profile/MyListings";
import { OfferCard } from "@/components/profile/OfferCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CityPicker } from "@/components/CityPicker";
import { Pagination, paginate } from "@/components/Pagination";
import { cn } from "@/lib/utils";
import type { ImpactSummary, MyListingsResponse, Offer, PointsLedgerEntry } from "@/types";

type SectionKey = "resumen" | "datos" | "publicaciones" | "recibidas" | "enviadas" | "puntos";

const SECTIONS: { key: SectionKey; label: string; path: string; icon: ComponentType<{ className?: string }> }[] = [
  { key: "resumen", label: "Resumen", path: "/perfil", icon: LayoutDashboard },
  { key: "datos", label: "Mis datos", path: "/perfil/datos", icon: UserCog },
  { key: "publicaciones", label: "Mis publicaciones", path: "/perfil/publicaciones", icon: Package },
  { key: "recibidas", label: "Propuestas recibidas", path: "/perfil/recibidas", icon: Inbox },
  { key: "enviadas", label: "Propuestas enviadas", path: "/perfil/enviadas", icon: Send },
  { key: "puntos", label: "Historial de puntos", path: "/perfil/puntos", icon: Coins },
];

function plural(n: number, one: string, many: string) {
  return `${n.toLocaleString("es-ES")} ${n === 1 ? one : many}`;
}

export function Profile() {
  const { section = "resumen" } = useParams<{ section?: string }>();
  const { user, refreshUser } = useAuth();
  const [mine, setMine] = useState<MyListingsResponse | null>(null);
  const [offers, setOffers] = useState<{ sent: Offer[]; received: Offer[] } | null>(null);
  const [ledger, setLedger] = useState<PointsLedgerEntry[]>([]);
  const [impact, setImpact] = useState<ImpactSummary | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState<{ matchId: string; bonusPoints: number } | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const [page, setPage] = useState(1);

  // Cada sección empieza en su primera página.
  useEffect(() => setPage(1), [section]);

  // En móvil el menú es una fila con scroll horizontal: deja visible la sección activa.
  useEffect(() => {
    navRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView?.({
      block: "nearest",
      inline: "center",
    });
  }, [section]);

  const refreshListings = useCallback(() => {
    api.get<MyListingsResponse>("/me/listings").then(setMine);
  }, []);
  const refreshOffers = useCallback(() => {
    api.get<{ sent: Offer[]; received: Offer[] }>("/offers").then(setOffers);
  }, []);

  useEffect(() => {
    if (!user) return;
    refreshListings();
    refreshOffers();
    api.get<PointsLedgerEntry[]>("/points/ledger").then(setLedger);
    api.get<ImpactSummary>("/impact").then(setImpact);
  }, [user, refreshListings, refreshOffers]);

  async function handleAccept(offerId: string) {
    setActionError(null);
    setAccepted(null);
    try {
      const res = await api.post<{ matchId: string; bonusPoints: number }>(`/offers/${offerId}/accept`);
      setAccepted({ matchId: res.matchId, bonusPoints: res.bonusPoints });
      refreshOffers();
      refreshListings();
      refreshUser();
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : "No se pudo aceptar la oferta (puede que el remitente ya no tenga puntos suficientes)."
      );
    }
  }

  async function handleReject(offerId: string) {
    await api.post(`/offers/${offerId}/reject`).catch(() => {});
    refreshOffers();
  }

  if (!user) return null;
  const current = SECTIONS.find((s) => s.key === section);
  if (!current) return <Navigate to="/perfil" replace />;

  const listingsCount = mine?.counts.total ?? 0;
  const pendingReceived = offers?.received.filter((o) => o.status === "PENDING").length ?? 0;
  const badges: Partial<Record<SectionKey, number | undefined>> = {
    publicaciones: mine?.counts.total,
    recibidas: pendingReceived || undefined,
    enviadas: offers?.sent.length,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 lg:py-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-800/60 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-400/15 text-lg font-semibold text-brand-200">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium text-white">{user.name}</p>
              <p className="text-xs text-neutral-400" data-testid="profile-listings-count">
                {mine ? plural(listingsCount, "publicación", "publicaciones") : "…"}
              </p>
            </div>
          </div>

          <nav
            ref={navRef}
            aria-label="Secciones del perfil"
            className="-mx-4 mt-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
          >
            {SECTIONS.map(({ key, label, path, icon: Icon }) => (
              <NavLink
                key={key}
                to={path}
                end
                className={({ isActive }) =>
                  cn(
                    "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
                    isActive
                      ? "bg-brand-400/10 font-medium text-brand-200"
                      : "text-neutral-400 hover:bg-white/5 hover:text-white"
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
                {badges[key] !== undefined && (
                  <span className="ml-auto rounded-full bg-white/10 px-2 text-xs text-neutral-300">{badges[key]}</span>
                )}
              </NavLink>
            ))}
            <div className="mx-2 my-1 hidden border-t border-white/10 lg:block" />
            <Link
              to="/deseos"
              className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-neutral-400 hover:bg-white/5 hover:text-white"
            >
              <Heart className="h-4 w-4" /> <span className="whitespace-nowrap">Mis deseos</span>
            </Link>
            <Link
              to="/matches"
              className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-neutral-400 hover:bg-white/5 hover:text-white"
            >
              <MessagesSquare className="h-4 w-4" /> <span className="whitespace-nowrap">Matches</span>
            </Link>
          </nav>
        </aside>

        <motion.section
          key={current.key}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          aria-labelledby="profile-section-title"
          className="min-w-0"
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h1 id="profile-section-title" className="text-2xl font-semibold text-white">
              {current.key === "resumen" ? `Hola, ${user.name}` : current.label}
            </h1>
            {current.key === "publicaciones" && (
              <Link to="/publicar">
                <Button size="sm">
                  <Plus className="h-4 w-4" /> Nueva publicación
                </Button>
              </Link>
            )}
            {current.key === "resumen" && <PointsBadge balance={user.pointsBalance} />}
          </div>

          {actionError && <p className="mb-4 text-sm text-red-400">{actionError}</p>}
          {accepted && current.key === "recibidas" && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime-400/25 bg-lime-400/5 p-4 text-sm"
            >
              <p className="flex items-center gap-2 text-lime-200">
                <Handshake className="h-5 w-5 shrink-0" />
                ¡Trueque aceptado! Ambos ganaron {accepted.bonusPoints} puntos. Ya pueden acordar la entrega en el chat.
              </p>
              <Link to={`/matches/${accepted.matchId}`}>
                <Button size="sm">
                  <MessagesSquare className="h-4 w-4" /> Ir al chat
                </Button>
              </Link>
            </div>
          )}

          {current.key === "resumen" && (
            <Summary
              email={user.email}
              mine={mine}
              pendingReceived={pendingReceived}
              sentCount={offers?.sent.length ?? 0}
              impact={impact}
            />
          )}

          {current.key === "datos" && <ProfileDetails />}

          {current.key === "publicaciones" && mine && (
            <>
              <MyListings listings={paginate(mine.items, page)} onDeleted={refreshListings} />
              <Pagination page={page} total={mine.items.length} onChange={setPage} label="Paginación de mis publicaciones" />
            </>
          )}

          {current.key === "recibidas" && offers && (
            <OfferList
              page={page}
              onPageChange={setPage}
              offers={offers.received}
              empty="Sin propuestas todavía."
              render={(o) => (
                <OfferCard key={o.id} offer={o} direction="received" onAccept={handleAccept} onReject={handleReject} />
              )}
            />
          )}

          {current.key === "enviadas" && offers && (
            <OfferList
              page={page}
              onPageChange={setPage}
              offers={offers.sent}
              empty="Aún no propones ningún trueque."
              render={(o) => <OfferCard key={o.id} offer={o} direction="sent" />}
            />
          )}

          {current.key === "puntos" && (
            <ul className="space-y-2">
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
          )}
        </motion.section>
      </div>
    </div>
  );
}

function OfferList({
  offers,
  empty,
  render,
  page,
  onPageChange,
}: {
  offers: Offer[];
  empty: string;
  render: (offer: Offer) => ReactNode;
  page: number;
  onPageChange: (page: number) => void;
}) {
  if (offers.length === 0) return <p className="text-sm text-neutral-500">{empty}</p>;
  return (
    <>
      <ul className="space-y-3">{paginate(offers, page).map(render)}</ul>
      <Pagination page={page} total={offers.length} onChange={onPageChange} label="Paginación de propuestas" />
    </>
  );
}

/** Datos de la cuenta: nombre y correo (solo lectura), país y ciudad. */
function ProfileDetails() {
  const { user } = useAuth();
  const [cityId, setCityId] = useState<string | undefined>(user?.city?.id);
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaved(true);
  }

  return (
    <form
      onSubmit={handleSave}
      className="max-w-xl space-y-4 rounded-2xl border border-white/10 bg-ink-800/60 p-6"
      aria-label="Mis datos"
    >
      <div>
        <Label htmlFor="profileName">Nombre</Label>
        <Input id="profileName" value={user.name} readOnly disabled />
      </div>
      <div>
        <Label htmlFor="profileEmail">Correo</Label>
        <Input id="profileEmail" type="email" value={user.email} readOnly disabled />
      </div>
      <div>
        <Label>País y ciudad</Label>
        <CityPicker
          value={cityId}
          onChange={(id) => {
            setCityId(id);
            setSaved(false);
          }}
        />
        <p className="mt-1 text-xs text-neutral-500">
          Descubrir te muestra publicaciones de tu país.
          {user.city ? ` Actualmente: ${user.city.name}, ${user.city.country}.` : " Aún no tienes ciudad registrada."}
        </p>
      </div>
      <Button type="submit">Guardar cambios</Button>
      {saved && (
        <p role="status" className="flex items-center gap-2 text-sm text-lime-300">
          <MailCheck className="h-4 w-4 shrink-0" /> Tus datos se guardaron correctamente.
        </p>
      )}
    </form>
  );
}

function StatTile({ label, value, to }: { label: string; value: number | string; to?: string }) {
  const body = (
    <div className="rounded-2xl border border-white/10 bg-ink-800/60 p-4 transition-colors hover:border-brand-400/40">
      <p className="text-2xl font-semibold text-white">{value}</p>
      <p className="text-sm text-neutral-400">{label}</p>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function Summary({
  email,
  mine,
  pendingReceived,
  sentCount,
  impact,
}: {
  email: string;
  mine: MyListingsResponse | null;
  pendingReceived: number;
  sentCount: number;
  impact: ImpactSummary | null;
}) {
  return (
    <div className="space-y-6">
      <p className="-mt-4 text-neutral-400">{email}</p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile
          label={mine?.counts.total === 1 ? "Publicación" : "Publicaciones"}
          value={mine?.counts.total ?? "…"}
          to="/perfil/publicaciones"
        />
        <StatTile label="Activas" value={mine?.counts.active ?? "…"} to="/perfil/publicaciones" />
        <StatTile label="Propuestas por responder" value={pendingReceived} to="/perfil/recibidas" />
        <StatTile label="Propuestas enviadas" value={sentCount} to="/perfil/enviadas" />
      </div>

      {impact && (
        <section className="rounded-2xl border border-lime-400/20 bg-lime-400/5 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-lime-400/15 text-lime-300">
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

      <PasswordReminder email={email} />
    </div>
  );
}

/** Envía al correo del usuario un enlace para crear una contraseña nueva. */
function PasswordReminder({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setError(null);
    setState("sending");
    try {
      const res = await api.post<{ message: string }>("/auth/forgot-password", { email });
      setMessage(res.message);
      setState("sent");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar el correo");
      setState("idle");
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-ink-800/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-400/10 text-brand-300">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <p className="font-medium text-white">Recordar contraseña</p>
            <p className="text-sm text-neutral-400">
              Te enviamos a <span className="text-neutral-300">{email}</span> un enlace para crear una contraseña nueva.
            </p>
          </div>
        </div>
        {state !== "sent" && (
          <Button variant="outline" size="sm" onClick={send} disabled={state === "sending"}>
            {state === "sending" ? "Enviando..." : "Enviarme el correo"}
          </Button>
        )}
      </div>
      {state === "sent" && message && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-lime-300">
          <MailCheck className="h-4 w-4 shrink-0" /> {message}
        </p>
      )}
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
    </section>
  );
}
