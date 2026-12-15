import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CityPicker } from "@/components/CityPicker";
import { api } from "@/lib/apiClient";
import type { Category, WishlistItem } from "@/types";

export function Wishlist() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [cityId, setCityId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  function refresh() {
    api.get<WishlistItem[]>("/wishlist").then(setItems);
  }

  useEffect(() => {
    refresh();
    api.get<Category[]>("/categories").then(setCategories);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      await api.post("/wishlist", {
        title,
        description: description || undefined,
        categoryId: categoryId || undefined,
        cityId,
      });
      setTitle("");
      setDescription("");
      refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    await api.del(`/wishlist/${id}`).catch(() => {});
    refresh();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-3xl px-4 py-14"
    >
      <h1 className="text-2xl font-semibold text-white">Mis deseos</h1>
      <p className="mt-1 text-neutral-400">
        Publica qué estás buscando y te avisamos cuando alguien suba algo parecido.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-ink-800/60 p-6 backdrop-blur-sm"
      >
        <div>
          <Label htmlFor="wishTitle">Qué buscas</Label>
          <Input id="wishTitle" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="wishDescription">Detalles (opcional)</Label>
          <Textarea id="wishDescription" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="wishCategory">Categoría (opcional)</Label>
            <Select id="wishCategory" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Cualquiera</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Ciudad (opcional)</Label>
            <CityPicker value={cityId} onChange={setCityId} />
          </div>
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? "Guardando..." : "Agregar a mis deseos"}
        </Button>
      </form>

      <ul className="mt-8 space-y-3">
        {items.map((w) => (
          <li
            key={w.id}
            className="flex items-start justify-between rounded-xl border border-white/10 bg-ink-800/60 p-4"
          >
            <div>
              <p className="font-medium text-neutral-100">{w.title}</p>
              {w.description && <p className="mt-1 text-sm text-neutral-400">{w.description}</p>}
              <p className="mt-1 text-xs text-neutral-500">
                {w.category?.name ?? "Cualquier categoría"} · {w.city ? `${w.city.name}, ${w.city.country}` : "Cualquier ciudad"}
              </p>
            </div>
            <button
              onClick={() => handleDelete(w.id)}
              className="text-neutral-500 hover:text-red-400"
              aria-label="Borrar"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {items.length === 0 && <p className="text-sm text-neutral-500">Aún no agregas nada a tu lista.</p>}
      </ul>
    </motion.div>
  );
}
