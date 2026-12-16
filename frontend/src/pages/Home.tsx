import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/ListingCard";
import { api } from "@/lib/apiClient";
import type { ListingsResponse } from "@/types";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } },
};

export function Home() {
  const [featured, setFeatured] = useState<ListingsResponse | null>(null);

  // Al bajar, el título del hero se encoge (hasta 55%) para darle
  // protagonismo al catálogo.
  const { scrollY } = useScroll();
  const reduceMotion = useReducedMotion();
  const titleScale = useTransform(scrollY, [0, 320], [1, reduceMotion ? 1 : 0.55], { clamp: true });
  const titleFontSize = useMotionTemplate`calc(var(--hero-title-size) * ${titleScale})`;

  useEffect(() => {
    api.get<ListingsResponse>("/listings?page=1").then(setFeatured).catch(() => {});
  }, []);

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-brand-500/25 blur-[100px] animate-float" />
        <div className="pointer-events-none absolute top-10 right-1/4 h-80 w-80 rounded-full bg-lime-400/15 blur-[100px] animate-float-delay" />

        <div className="relative mx-auto max-w-6xl px-4 py-24 text-center sm:py-32">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-medium text-brand-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Economía circular entre personas reales
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={{ fontSize: titleFontSize }}
            className="font-bold leading-[1.05] tracking-tight text-white [--hero-title-size:2.25rem] sm:[--hero-title-size:3.75rem]"
          >
            Dale una <span className="text-gradient">segunda vida</span>
            <br />a tus objetos
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-5 max-w-xl text-lg text-neutral-400"
          >
            Intercambia lo que ya no usas por lo que necesitas. Sin dinero de por
            medio, solo trueques entre personas.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 flex justify-center gap-3"
          >
            <Link to="/registro">
              <Button size="lg">
                Comenzar ahora
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/catalogo">
              <Button size="lg" variant="outline">
                Ver catálogo
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-white">Publicaciones destacadas</h2>
          <Link
            to="/catalogo"
            className="group flex items-center gap-1 text-sm font-medium text-brand-300 hover:text-brand-200"
          >
            Ver todo el catálogo
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {featured?.items.slice(0, 4).map((listing) => (
            <motion.div key={listing.id} variants={item}>
              <ListingCard listing={listing} />
            </motion.div>
          ))}
        </motion.div>
      </section>
    </div>
  );
}
