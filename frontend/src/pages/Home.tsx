import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Package, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListingCard } from "@/components/ListingCard";
import { AnimatedCount } from "@/components/AnimatedCount";
import { PAGE_SIZE, Pagination } from "@/components/Pagination";
import { api } from "@/lib/apiClient";
import type { ListingsResponse } from "@/types";

/** Publicaciones por página en la portada; con más aparece el paginador. */
export const FEATURED_COUNT = PAGE_SIZE;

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
  const [page, setPage] = useState(1);
  const sectionRef = useRef<HTMLElement>(null);

  // Al bajar, el título del hero se encoge (hasta 55%) para darle
  // protagonismo al catálogo.
  const { scrollY } = useScroll();
  const reduceMotion = useReducedMotion();
  const titleScale = useTransform(scrollY, [0, 320], [1, reduceMotion ? 1 : 0.55], { clamp: true });
  const titleFontSize = useMotionTemplate`calc(var(--hero-title-size) * ${titleScale})`;

  useEffect(() => {
    api
      .get<ListingsResponse>(`/listings?page=${page}&pageSize=${FEATURED_COUNT}`)
      .then(setFeatured)
      .catch(() => {});
  }, [page]);

  function goToPage(next: number) {
    setPage(next);
    sectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-brand-500/25 blur-[100px] animate-float" />
        <div className="pointer-events-none absolute top-10 right-1/4 h-80 w-80 rounded-full bg-lime-400/15 blur-[100px] animate-float-delay" />

        <div className="relative mx-auto max-w-6xl px-4 pb-8 pt-12 text-center sm:pb-10 sm:pt-16">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-400/10 px-4 py-1.5 text-xs font-medium text-brand-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Economía circular entre personas reales
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            style={{ fontSize: titleFontSize }}
            className="font-bold leading-[1.05] tracking-tight text-white [--hero-title-size:2rem] sm:[--hero-title-size:3rem]"
          >
            Dale una <span className="text-gradient">segunda vida</span>
            <br />a tus objetos
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-3 max-w-xl text-base text-neutral-400 sm:text-lg"
          >
            Intercambia lo que ya no usas por lo que necesitas. Sin dinero de por
            medio, solo trueques entre personas.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 flex flex-wrap items-center justify-center gap-3"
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

          {featured && (
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mx-auto mt-6 inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-neutral-300"
              aria-live="polite"
            >
              <Package className="h-4 w-4 text-brand-300" aria-hidden />
              <AnimatedCount value={featured.total} className="text-lg font-semibold tabular-nums text-white" />
              {featured.total === 1 ? "publicación disponible" : "publicaciones disponibles"}
            </motion.p>
          )}
        </div>
      </section>

      <section ref={sectionRef} className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 pt-2">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-semibold text-white">Publicaciones destacadas</h2>
            <p className="text-sm text-neutral-400">Las más recientes primero</p>
          </div>
          <Link
            to="/catalogo"
            className="group flex items-center gap-1 text-sm font-medium text-brand-300 hover:text-brand-200"
          >
            Ver todo el catálogo
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <motion.div
          key={page}
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        >
          {featured?.items.slice(0, FEATURED_COUNT).map((listing) => (
            <motion.div key={listing.id} variants={item}>
              <ListingCard listing={listing} />
            </motion.div>
          ))}
        </motion.div>
        {featured && (
          <Pagination
            page={page}
            total={featured.total}
            pageSize={FEATURED_COUNT}
            onChange={goToPage}
            label="Paginación de publicaciones"
          />
        )}
      </section>
    </div>
  );
}
