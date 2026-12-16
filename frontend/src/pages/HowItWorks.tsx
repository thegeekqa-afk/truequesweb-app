import { motion } from "framer-motion";
import { PackagePlus, Search, Heart, PartyPopper, MessagesSquare, Handshake } from "lucide-react";

const STEPS = [
  {
    icon: PackagePlus,
    title: "1. Publica lo que ya no usas",
    text: "Completa título, descripción, qué buscas a cambio, categoría, país y ciudad, y sube una foto (obligatoria, solo una; si pesa mucho la reducimos por ti). En los objetos indica el estado con estrellas: 5 nuevo, 4 casi nuevo, 3 bueno, 2 aceptable y 1 malo. Si ofreces un servicio, indica su duración.",
  },
  {
    icon: Search,
    title: "2. Explora el catálogo",
    text: "Filtra entre más de 35 categorías o busca por palabra clave. Cada publicación muestra su foto, quién la publica, su estado en estrellas y la bandera del país donde está.",
  },
  {
    icon: Heart,
    title: "3. Dale «me gusta» en Descubrir",
    text: "Desliza las publicaciones de otras personas: corazón si te interesa, X para pasar. También puedes dar «me gusta» desde el detalle de cualquier publicación.",
  },
  {
    icon: PartyPopper,
    title: "4. ¡Match!",
    text: "Si a la otra persona también le gusta algo tuyo, hay match: lo celebramos con una animación que muestra los dos artículos que los conectaron.",
  },
  {
    icon: MessagesSquare,
    title: "5. Chatea sobre los artículos",
    text: "En Matches se abre un chat con esa persona. Arriba verás el nombre y la foto de los artículos por los que hicieron match.",
  },
  {
    icon: Handshake,
    title: "6. Propón y acepta trueques",
    text: "Propón un trueque directo (tu publicación a cambio) o canjea con puntos: el dueño la ve en Perfil › Propuestas recibidas, con la fecha y una miniatura de lo que ofreces. Al aceptarla, ambos ganan 10 puntos, los puntos del canje pasan de quien compra a quien entrega, y el trueque aparece en Matches con su fecha y un chat para acordar la entrega.",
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
          Truequesweb conecta personas de todos los países de habla hispana que quieren intercambiar objetos y servicios sin usar dinero.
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
