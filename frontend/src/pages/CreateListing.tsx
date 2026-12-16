import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StarRatingInput } from "@/components/StarRating";
import { CountryFlag } from "@/components/CountryFlag";
import { api, ApiError } from "@/lib/apiClient";
import { COUNTRIES } from "@/lib/countries";
import { prepareImage } from "@/lib/prepareImage";
import { useCities } from "@/lib/useCities";
import type { Category, Listing, ListingCondition, ListingType } from "@/types";

export function CreateListing() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [listingType, setListingType] = useState<ListingType>("ITEM");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [wantedExchange, setWantedExchange] = useState("");
  const [country, setCountry] = useState("");
  const [cityName, setCityName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<ListingCondition | null>(null);
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [pointsValue, setPointsValue] = useState<number | "">("");
  const [allowDirectTrade, setAllowDirectTrade] = useState(true);
  const [allowPoints, setAllowPoints] = useState(false);
  const [allowHybrid, setAllowHybrid] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const { cities } = useCities();
  const citySuggestions = useMemo(
    () => cities.filter((c) => c.country === country).map((c) => c.name),
    [cities, country]
  );
  const previewUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<Category[]>("/categories").then(setCategories);
  }, []);

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    setFileError(null);
    if (!selected) {
      setPhoto(null);
      return;
    }
    setPreparingPhoto(true);
    try {
      setPhoto(await prepareImage(selected));
    } catch (err) {
      setPhoto(null);
      e.target.value = "";
      setFileError(err instanceof Error ? err.message : "No se pudo usar esa foto");
    } finally {
      setPreparingPhoto(false);
    }
  }

  const needsPointsValue = allowPoints || allowHybrid;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    // Mínimo obligatorio: título, descripción, qué buscas a cambio, categoría,
    // estado (objetos), país, ciudad y una foto.
    if (!categoryId) {
      setError("Elige una categoría");
      return;
    }
    if (listingType === "ITEM" && !condition) {
      setError("Indica el estado del artículo con las estrellas");
      return;
    }
    if (!country) {
      setError("Selecciona el país");
      return;
    }
    if (cityName.trim().length < 2) {
      setError("Escribe la ciudad");
      return;
    }
    if (!photo) {
      setError("Agrega una foto del artículo o servicio");
      return;
    }
    if (needsPointsValue && (!pointsValue || Number(pointsValue) <= 0)) {
      setError("Indica un valor en puntos mayor a 0 (lo requieren los modos puntos/híbrido)");
      return;
    }

    setLoading(true);
    try {
      const form = new FormData();
      form.append("file", photo);
      const { url } = await api.post<{ url: string }>("/uploads", form);

      const listing = await api.post<Listing>("/listings", {
        title,
        description,
        wantedExchange,
        country,
        cityName: cityName.trim(),
        categoryId,
        condition: listingType === "ITEM" ? condition : undefined,
        imageUrls: [url],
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
            <Select
              id="category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="" disabled>
                Elige una categoría
              </option>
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
              <StarRatingInput id="condition" value={condition} onChange={setCondition} />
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

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="country">País</Label>
            <div className="relative">
              <Select
                id="country"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className={country ? "pl-10" : undefined}
              >
                <option value="" disabled>
                  Selecciona un país
                </option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {country && (
                <CountryFlag
                  country={country}
                  className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-5 -translate-y-1/2"
                />
              )}
            </div>
          </div>
          <div>
            <Label htmlFor="city">Ciudad</Label>
            <Input
              id="city"
              required
              minLength={2}
              maxLength={80}
              placeholder="Escribe tu ciudad"
              list="city-suggestions"
              autoComplete="address-level2"
              value={cityName}
              onChange={(e) => setCityName(e.target.value)}
            />
            <datalist id="city-suggestions">
              {citySuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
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
          <Label htmlFor="photo">Foto (obligatoria, solo una)</Label>
          <div className="flex items-center gap-4">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Vista previa de la foto"
                className="h-20 w-20 shrink-0 rounded-xl border border-white/10 object-cover"
              />
            )}
            <input
              id="photo"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="block w-full text-sm text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-brand-400 file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink-950 hover:file:bg-brand-300"
            />
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            {preparingPhoto
              ? "Preparando la foto..."
              : "JPG, PNG o WEBP. Si pesa más de 2MB la reducimos automáticamente."}
          </p>
          {fileError && <p className="mt-1 text-sm text-red-400">{fileError}</p>}
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button type="submit" disabled={loading || preparingPhoto}>
          {loading ? "Publicando..." : "Publicar"}
        </Button>
      </form>
    </motion.div>
  );
}
