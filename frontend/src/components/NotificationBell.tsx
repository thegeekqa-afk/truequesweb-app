import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Handshake, Heart, Inbox, MessageCircle, Sparkles, XCircle } from "lucide-react";
import { api } from "@/lib/apiClient";
import { cn, formatPublishedAt } from "@/lib/utils";
import type { AppNotification, NotificationType } from "@/types";

/** Cada cuánto se consulta si hay notificaciones nuevas. */
export const NOTIFICATIONS_POLL_MS = 15_000;
/** Evento para que otras pantallas (p. ej. el chat) pidan refrescar la campanita. */
export const NOTIFICATIONS_CHANGED_EVENT = "truequesweb:notifications-changed";

const TYPE_ICON: Record<NotificationType, ComponentType<{ className?: string }>> = {
  MATCH_FOUND: Heart,
  CHAT_MESSAGE: MessageCircle,
  OFFER_RECEIVED: Inbox,
  OFFER_ACCEPTED: Handshake,
  OFFER_REJECTED: XCircle,
  WISHLIST_MATCH: Sparkles,
};

const TYPE_LABEL: Record<NotificationType, string> = {
  MATCH_FOUND: "Nuevo match",
  CHAT_MESSAGE: "Mensaje nuevo",
  OFFER_RECEIVED: "Propuesta recibida",
  OFFER_ACCEPTED: "Propuesta aceptada",
  OFFER_REJECTED: "Propuesta rechazada",
  WISHLIST_MATCH: "Coincide con tus deseos",
};

/** Marca como leídas las notificaciones de un destino (p. ej. el chat que se está viendo). */
export async function markNotificationsReadByLink(link: string) {
  await api.post("/notifications/read-all", { link }).catch(() => {});
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const refresh = useCallback(() => {
    api.get<AppNotification[]>("/notifications").then(setNotifications).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, NOTIFICATIONS_POLL_MS);
    // Al volver a la pestaña o cuando otra pantalla cambia algo, se actualiza al momento.
    window.addEventListener("focus", refresh);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
    };
  }, [refresh]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  function toggle() {
    if (!open) refresh();
    setOpen((o) => !o);
  }

  async function handleOpen(n: AppNotification) {
    setOpen(false);
    if (!n.read) {
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      await api.post(`/notifications/${n.id}/read`).catch(() => {});
    }
    if (n.link) navigate(n.link);
  }

  async function markAllRead() {
    setNotifications((prev) => prev.map((x) => ({ ...x, read: true })));
    await api.post("/notifications/read-all").catch(() => {});
  }

  const label = unreadCount > 0 ? `Notificaciones (${unreadCount} sin leer)` : "Notificaciones";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggle}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-300 hover:bg-white/5 hover:text-brand-300"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span
            data-testid="notifications-badge"
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-lime-400 px-1 text-[10px] font-bold text-ink-950"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notificaciones"
          className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-ink-800 shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
            <p className="whitespace-nowrap text-sm font-medium text-white">
              Notificaciones
              {unreadCount > 0 && <span className="ml-1.5 text-xs text-lime-300">{unreadCount} sin leer</span>}
            </p>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-brand-300 hover:underline"
                title="Marcar todas como leídas"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Marcar leídas
              </button>
            )}
          </div>
          <ul className="max-h-[26rem] overflow-y-auto">
            {notifications.length === 0 ? (
              <li className="p-4 text-sm text-neutral-500">Sin notificaciones todavía.</li>
            ) : (
              notifications.map((n) => {
                const Icon = TYPE_ICON[n.type] ?? Bell;
                return (
                  <li key={n.id} className="border-b border-white/5 last:border-0">
                    <button
                      onClick={() => handleOpen(n)}
                      data-testid="notification"
                      data-unread={!n.read || undefined}
                      className={cn(
                        "flex w-full gap-3 p-3 text-left text-sm hover:bg-white/5",
                        !n.read && "bg-brand-400/5"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                          n.read ? "bg-white/5 text-neutral-500" : "bg-brand-400/15 text-brand-300"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                          <span className={cn(!n.read && "text-brand-300")}>{TYPE_LABEL[n.type] ?? "Aviso"}</span>
                          <time dateTime={n.createdAt}>{formatPublishedAt(n.createdAt)}</time>
                        </span>
                        <span className={cn("mt-0.5 block text-neutral-300", !n.read && "font-medium text-neutral-100")}>
                          {n.message}
                        </span>
                      </span>
                      {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-lime-400" aria-label="Sin leer" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
