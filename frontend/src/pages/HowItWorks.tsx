import { motion } from "framer-motion";
import { PackagePlus, Search, MessageSquareHeart, Handshake } from "lucide-react";

const STEPS = [
  {
    icon: PackagePlus,
    title: "1. Publica lo que ya no usas",
    text: "Sube fotos, describe el estado del objeto y qué te gustaría recibir a cambio.",
  },
  {
    icon: Search,
    title: "2. Explora el catálogo",
    text: "Busca por categoría o palabra clave lo que necesitas entre las publicaciones de otros usuarios.",
  },
  {
    icon: MessageSquareHeart,
    title: "3. Propón un trueque",
    text: "Contacta al dueño de la publicación y propón qué puedes ofrecer a cambio.",
  },
  {
    icon: Handshake,
    title: "4. Acuerden el intercambio",
    text: "Pónganse de acuerdo en los detalles y concreten el trueque entre ustedes.",
  },
];

export function HowItWorks() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <h1 className="text-3xl font-semibold text-white">
          Cómo <span className="text-gradient">funciona</span>
        </h1>
        <p className="mt-2 text-neutral-400">
          Truequesweb conecta personas que quieren intercambiar objetos sin usar dinero.
        </p>
      </motion.div>

      <div className="relative mt-14 space-y-8">
        <div className="absolute left-6 top-6 bottom-6 hidden w-px bg-gradient-to-b from-brand-400/60 via-white/10 to-transparent sm:block" />
        {STEPS.map((step, i) => {
          const Icon = step.icon;
          const accent = i % 2 === 0 ? "brand" : "lime";
          return (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="relative flex items-start gap-5 rounded-2xl border border-white/10 bg-ink-800/60 p-5 backdrop-blur-sm sm:pl-6"
            >
              <span
                className={
                  accent === "brand"
                    ? "relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-400 text-ink-950 shadow-glow-sm"
                    : "relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-lime-400 text-ink-950 shadow-glow-lime"
                }
              >
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-medium text-white">{step.title}</h2>
                <p className="mt-1 text-neutral-400">{step.text}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
