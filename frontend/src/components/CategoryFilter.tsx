import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

/** Filtro de categoría como desplegable (con 35+ categorías, los chips ocupaban media pantalla). */
export function CategoryFilter({
  categories,
  active,
  onChange,
  className,
}: {
  categories: Category[];
  active: string | null;
  onChange: (slug: string | null) => void;
  className?: string;
}) {
  return (
    <Select
      aria-label="Categoría"
      value={active ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      className={cn("sm:w-64", className)}
    >
      <option value="">Todas las categorías</option>
      {categories.map((c) => (
        <option key={c.id} value={c.slug}>
          {c.name}
        </option>
      ))}
    </Select>
  );
}
