import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CityPicker } from "@/components/CityPicker";
import { api, ApiError } from "@/lib/apiClient";
import { CONDITION_LABELS } from "@/lib/utils";
import type { Category, Listing, ListingCondition, ListingType } from "@/types";

const MAX_IMAGES = 2;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function CreateListing() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [listingType, setListingType] = useState<ListingType>("ITEM");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [wantedExchange, setWantedExchange] = useState("");
  const [cityId, setCityId] = useState<string | undefined>(undefined);
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<ListingCondition>("GOOD");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [pointsValue, setPointsValue] = useState<number | "">("");
  const [allowDirectTrade, setAllowDirectTrade] = useState(true);
  const [allowPoints, setAllowPoints] = useState(false);
  const [allowHybrid, setAllowHybrid] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<Category[]>("/categories").then((cats) => {
      setCategories(cats);
      if (cats[0]) setCategoryId(cats[0].id);
    });
  }, []);

  function handleFilesChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    setFileError(null);

    if (selected.length > MAX_IMAGES) {
      setFileError(`Máximo ${MAX_IMAGES} fotos por publicación`);
      setFiles(selected.slice(0, MAX_IMAGES));
      return;
    }
    const tooBig = selected.find((f) => f.size > MAX_IMAGE_BYTES);
    if (tooBig) {
      setFileError(`"${tooBig.name}" supera los 2MB`);
      setFiles([]);
      e.target.value = "";
      return;
    }
    setFiles(selected);
  }

  const needsPointsValue = allowPoints || allowHybrid;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!cityId) {
      setError("Selecciona una ciudad");
      return;
    }
    if (needsPointsValue && (!pointsValue || Number(pointsValue) <= 0)) {
      setError("Indica un valor en puntos mayor a 0 (lo requieren los modos puntos/híbrido)");
      return;
    }

    setLoading(true);
    try {
      const imageUrls: string[] = [];
      for (const file of files) {
        const form = new FormData();
        form.append("file", file);
        const { url } = await api.post<{ url: string }>("/uploads", form);
        imageUrls.push(url);
      }

      const listing = await api.post<Listing>("/listings", {
        title,
        description,
        wantedExchange,
        cityId,
        categoryId,
        condition,
        imageUrls,
        listingType,
        durationMinutes: listingType === "SERVICE" ? durationMinutes : undefined,
        pointsValue: pointsValue === "" ? undefined : Number(pointsValue),
        allowDirectTrade,
        allowPoints,
        allowHybrid,
      });

      navigate(`/catalogo/${listing.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo crear la publicación");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-xl px-4 py-10"
    >
      <h1 className="text-2xl font-semibold text-white">Nueva publicación</h1>
      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-ink-800/60 p-6 backdrop-blur-sm"
      >
        <div>
          <Label>¿Qué vas a publicar?</Label>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={listingType === "ITEM" ? "default" : "outline"}
              onClick={() => setListingType("ITEM")}
            >
              Objeto
            </Button>
            <Button
              type="button"
              size="sm"
              variant={listingType === "SERVICE" ? "default" : "outline"}
              onClick={() => setListingType("SERVICE")}
            >
              Servicio (banco de tiempo)
            </Button>
          </div>
        </div>

        <div>
          <Label htmlFor="title">Título</Label>
          <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="description">Descripción</Label>
          <Textarea
            id="description"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="wanted">Qué busco a cambio</Label>
          <Textarea
            id="wanted"
            required
            value={wantedExchange}
            onChange={(e) => setWantedExchange(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="category">Categoría</Label>
            <Select id="category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          {listingType === "ITEM" ? (
            <div>
              <Label htmlFor="condition">Estado</Label>
              <Select
                id="condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ListingCondition)}
              >
                {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <div>
              <Label htmlFor="duration">Duración (minutos)</Label>
              <Input
                id="duration"
                type="number"
                min={15}
                step={15}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              />
            </div>
          )}
        </div>

        <div>
          <Label>Ciudad</Label>
          <CityPicker value={cityId} onChange={setCityId} required />
        </div>

        <div className="rounded-xl border border-white/10 p-4">
          <Label className="mb-3">Formas de trueque que aceptas</Label>
          <div className="space-y-2 text-sm text-neutral-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allowDirectTrade}
                onChange={(e) => setAllowDirectTrade(e.target.checked)}
              />
              Trueque directo (otra publicación a cambio)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allowPoints}
                onChange={(e) => setAllowPoints(e.target.checked)}
              />
              Canje con puntos
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allowHybrid}
                onChange={(e) => setAllowHybrid(e.target.checked)}
              />
              Híbrido (objeto/servicio + dinero, con escrow simulado)
            </label>
          </div>
          {needsPointsValue && (
            <div className="mt-3">
              <Label htmlFor="pointsValue">Valor estimado en puntos</Label>
              <Input
                id="pointsValue"
                type="number"
                min={1}
                value={pointsValue}
                onChange={(e) => setPointsValue(e.target.value === "" ? "" : Number(e.target.value))}
              />
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="images">Imágenes (máx. {MAX_IMAGES}, 2MB cada una)</Label>
          <input
            id="images"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            onChange={handleFilesChange}
            className="block w-full text-sm text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-brand-400 file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink-950 hover:file:bg-brand-300"
          />
          {fileError && <p className="mt-1 text-sm text-red-400">{fileError}</p>}
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button type="submit" disabled={loading}>
          {loading ? "Publicando..." : "Publicar"}
        </Button>
      </form>
    </motion.div>
  );
}
