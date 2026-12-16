import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/apiClient";

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres");
    if (password !== confirm) return setError("Las contraseñas no coinciden");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cambiar la contraseña");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-sm items-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full rounded-2xl border border-white/10 bg-ink-800/60 p-7 backdrop-blur-sm"
      >
        <h1 className="text-2xl font-semibold text-white">Nueva contraseña</h1>
        {!token ? (
          <p className="mt-4 text-sm text-neutral-400">
            Este enlace no es válido.{" "}
            <Link to="/recuperar-contrasena" className="text-brand-300 hover:underline">
              Pide uno nuevo
            </Link>
            .
          </p>
        ) : done ? (
          <div role="status" className="mt-6 space-y-4 text-sm">
            <p className="flex items-center gap-2 text-lime-300">
              <CheckCircle2 className="h-5 w-5" /> Tu contraseña se cambió correctamente.
            </p>
            <Link to="/login">
              <Button className="w-full">Iniciar sesión</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="password">Contraseña nueva</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="confirm">Repite la contraseña</Label>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            {error && (
              <p className="text-sm text-red-400">
                {error}{" "}
                {error.includes("Pide uno nuevo") && (
                  <Link to="/recuperar-contrasena" className="text-brand-300 hover:underline">
                    Pedir enlace
                  </Link>
                )}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Guardando..." : "Guardar contraseña"}
            </Button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
