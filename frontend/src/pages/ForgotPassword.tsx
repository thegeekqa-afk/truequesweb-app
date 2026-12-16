import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/apiClient";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<{ message: string }>("/auth/forgot-password", { email });
      setSentMessage(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar el correo");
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
        <h1 className="text-2xl font-semibold text-white">Recuperar contraseña</h1>
        {sentMessage ? (
          <div role="status" className="mt-6 flex gap-3 rounded-xl border border-lime-400/20 bg-lime-400/5 p-4 text-sm">
            <MailCheck className="h-5 w-5 shrink-0 text-lime-300" />
            <p className="text-neutral-300">{sentMessage}</p>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-neutral-400">
              Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Enviando..." : "Enviar enlace"}
              </Button>
            </form>
          </>
        )}
        <p className="mt-4 text-sm text-neutral-400">
          <Link to="/login" className="text-brand-300 hover:underline">
            Volver a iniciar sesión
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
