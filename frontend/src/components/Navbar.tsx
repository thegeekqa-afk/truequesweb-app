import { Link, NavLink, useNavigate } from "react-router-dom";
import { Repeat } from "lucide-react";
import { useAuth } from "@/lib/authContext";
import { Button } from "@/components/ui/button";
import { PointsBadge } from "@/components/PointsBadge";
import { NotificationBell } from "@/components/NotificationBell";
import { cn } from "@/lib/utils";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative text-sm font-medium transition-colors hover:text-brand-300 py-1",
    isActive ? "text-brand-300" : "text-neutral-300",
    "after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-brand-400 after:transition-all after:duration-300",
    isActive ? "after:w-full" : "after:w-0 hover:after:w-full"
  );

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-ink-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="group flex items-center gap-2 font-display font-semibold text-white">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-ink-900 ring-1 ring-brand-400/40">
            <Repeat className="h-4 w-4 text-brand-300" />
            <span className="absolute inset-0 rounded-full bg-brand-400/30 blur-md animate-pulse-glow" />
          </span>
          <span className="text-gradient">Truequesweb</span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink to="/catalogo" className={navLinkClass}>
            Catálogo
          </NavLink>
          <NavLink to="/como-funciona" className={navLinkClass}>
            Cómo funciona
          </NavLink>
          {user && (
            <>
              <NavLink to="/publicar" className={navLinkClass}>
                Publicar
              </NavLink>
              <NavLink to="/descubrir" className={navLinkClass}>
                Descubrir
              </NavLink>
              <NavLink to="/matches" className={navLinkClass}>
                Matches
              </NavLink>
              <NavLink to="/deseos" className={navLinkClass}>
                Mis deseos
              </NavLink>
            </>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <PointsBadge balance={user.pointsBalance} />
              <NotificationBell />
              <Link
                to="/perfil"
                className="hidden text-sm font-medium text-neutral-300 hover:text-brand-300 sm:block"
              >
                {user.name}
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
              >
                Salir
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Iniciar sesión
                </Button>
              </Link>
              <Link to="/registro">
                <Button size="sm">Comenzar ahora</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
