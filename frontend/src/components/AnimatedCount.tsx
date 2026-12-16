import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";

const nf = new Intl.NumberFormat("es-ES");

/** Número que sube desde 0 hasta `value` (sin animación si se prefiere movimiento reducido). */
export function AnimatedCount({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduceMotion) {
      el.textContent = nf.format(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => (el.textContent = nf.format(Math.round(v))),
    });
    return () => controls.stop();
  }, [value, reduceMotion]);

  return (
    <span ref={ref} className={className} aria-label={nf.format(value)}>
      {nf.format(value)}
    </span>
  );
}
