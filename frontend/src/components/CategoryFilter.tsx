import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

export function CategoryFilter({
  categories,
  active,
  onChange,
}: {
  categories: Category[];
  active: string | null;
  onChange: (slug: string | null) => void;
}) {
  const options = [{ id: "__all", name: "Todas", slug: null as string | null }, ...categories];

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((c) => {
        const isActive = active === c.slug;
        return (
          <button
            key={c.id}
            onClick={() => onChange(c.slug)}
            className={cn(
              "relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              isActive ? "text-ink-950" : "border border-white/10 text-neutral-300 hover:text-brand-200"
            )}
          >
            {isActive && (
              <motion.span
                layoutId="category-pill"
                className="absolute inset-0 rounded-full bg-brand-400"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            <span className="relative">{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}
