import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StarRatingInput } from "@/components/StarRating";
import { CountryFlag } from "@/components/CountryFlag";
import { ListingImage } from "@/components/ListingImage";
import { api, ApiError } from "@/lib/apiClient";
import { COUNTRIES } from "@/lib/countries";
import { prepareImage } from "@/lib/prepareImage";
import { useCities } from "@/lib/useCities";
import type { Category, Listing, ListingCondition, ListingType } from "@/types";

type Field = "title" | "wanted" | "category" | "condition" | "duration" | "country" | "city" | "photo" | "pointsValue";
type FieldErrors = Partial<Record<Field, string>>;

/** Asterisco de campo obligatorio (el texto lo explica la leyenda del formulario). */
function Req() {
  return (
    <span className="ml-0.5 text-red-400" aria-hidden>
      *
    </span>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-red-400">
      {message}
    </p>
  );
}

/** Atributos de accesibilidad para un campo con posible error. */
function invalidProps(field: Field, errors: FieldErrors) {
  return errors[field]
    ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` }
    : {};
}

/**
 * Formulario de publicación. En /publicar crea una nueva; en /editar/:id
 * carga la publicación propia y guarda los cambios (la foto es opcional:
 * si no se elige otra, se mantiene la actual).
 */
export function CreateListing() {
  const navigate = useNavigate();
  const { id: editingId } = useParams<{ id: string }>();
  const isEditing = !!editingId;
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState<string | null>(null);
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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  /** Borra el mensaje de un campo en cuanto el usuario lo corrige. */
  function clearError(field: Field) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  useEffect(() => {
    api.get<Category[]>("/categories").then(setCategories);
  }, []);

  useEffect(() => {
    if (!editingId) return;
    api
      .get<Listing>(`/listings/${editingId}`)
      .then((l) => {
        setListingType(l.listingType);
        setTitle(l.title);
        setDescription(l.description);
        setWantedExchange(l.wantedExchange);
        setCountry(l.country);
        setCityName(l.cityName);
        setCategoryId(l.category.id);
        setCondition(l.listingType === "ITEM" ? l.condition : null);
        setDurationMinutes(l.durationMinutes ?? 60);
        setPointsValue(l.pointsValue ?? "");
        setAllowDirectTrade(l.allowDirectTrade);
        setAllowPoints(l.allowPoints);
        setCurrentPhotoUrl(l.images[0]?.url ?? null);
      })
      .catch(() => setLoadError("No se encontró la publicación"));
  }, [editingId]);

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

  const needsPointsValue = allowPoints;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    // Obligatorios: título, qué buscas a cambio, categoría, estado (objetos) o
    // duración (servicios), país, ciudad y una foto. La descripción es opcional.
    const errors: FieldErrors = {};
    if (!title.trim()) errors.title = "Escribe un título";
    if (!wantedExchange.trim()) errors.wanted = "Cuéntanos qué buscas a cambio";
    if (!categoryId) errors.category = "Elige una categoría";
    if (listingType === "ITEM" && !condition) errors.condition = "Indica el estado del artículo con las estrellas";
    if (listingType === "SERVICE" && (!durationMinutes || durationMinutes <= 0)) {
      errors.duration = "Indica la duración en minutos";
    }
    if (!country) errors.country = "Selecciona el país";
    if (cityName.trim().length < 2) errors.city = "Escribe la ciudad (mínimo 2 letras)";
    if (!photo && !currentPhotoUrl) errors.photo = "Agrega una foto del artículo o servicio";
    if (needsPointsValue && (!pointsValue || Number(pointsValue) <= 0)) {
      errors.pointsValue = "Indica un valor en puntos mayor a 0 para aceptar canje con puntos";
    }
    setFieldErrors(errors);
    const firstInvalid = Object.keys(errors)[0] as Field | undefined;
    if (firstInvalid) {
      setError("Revisa los campos marcados en rojo");
      // Los ids de los campos coinciden con su nombre.
      document.getElementById(firstInvalid)?.focus?.();
      return;
    }

    setLoading(true);
    try {
      let imageUrls: string[] | undefined;
      if (photo) {
        const form = new FormData();
        form.append("file", photo);
        const { url } = await api.post<{ url: string }>("/uploads", form);
        imageUrls = [url];
      }

      const fields = {
        title: title.trim(),
        description: description.trim(),
        wantedExchange,
        country,
        cityName: cityName.trim(),
        categoryId,
        condition: listingType === "ITEM" ? condition : undefined,
        imageUrls,
        durationMinutes: listingType === "SERVICE" ? durationMinutes : undefined,
        pointsValue: pointsValue === "" ? (isEditing ? null : undefined) : Number(pointsValue),
        allowDirectTrade,
        allowPoints,
      };

      const listing = isEditing
        ? await api.put<Listing>(`/listings/${editingId}`, fields)
        : await api.post<Listing>("/listings", { ...fields, listingType });

      navigate(isEditing ? "/perfil/publicaciones" : `/catalogo/${listing.id}`);
    } catch (err) {
      const fallback = isEditing ? "No se pudieron guardar los cambios" : "No se pudo crear la publicación";
      setError(err instanceof ApiError ? err.message : fallback);
    } finally {
      setLoading(false);
    }
  }

  if (loadError) {
    return <p className="mx-auto max-w-xl px-4 py-16 text-center text-neutral-500">{loadError}</p>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-xl px-4 py-10"
    >
      <h1 className="text-2xl font-semibold text-white">{isEditing ? "Editar publicación" : "Nueva publicación"}</h1>
      <p className="mt-1 text-sm text-neutral-400" data-testid="required-legend">
        Los campos marcados con <span className="text-red-400">*</span> son obligatorios.
      </p>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-ink-800/60 p-6 backdrop-blur-sm"
      >
        <div hidden={isEditing}>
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
          <Label htmlFor="title">
            Título
            <Req />
          </Label>
          <Input
            id="title"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError("title");
            }}
            {...invalidProps("title", fieldErrors)}
          />
          <FieldError id="title-error" message={fieldErrors.title} />
        </div>
        <div>
          <Label htmlFor="description">
            Descripción <span className="font-normal text-neutral-500">(opcional)</span>
          </Label>
          <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="wanted">
            Qué busco a cambio
            <Req />
          </Label>
          <Textarea
            id="wanted"
            required
            value={wantedExchange}
            onChange={(e) => {
              setWantedExchange(e.target.value);
              clearError("wanted");
            }}
            {...invalidProps("wanted", fieldErrors)}
          />
          <FieldError id="wanted-error" message={fieldErrors.wanted} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="category">
              Categoría
              <Req />
            </Label>
            <Select
              id="category"
              required
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                clearError("category");
              }}
              {...invalidProps("category", fieldErrors)}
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
            <FieldError id="category-error" message={fieldErrors.category} />
          </div>
          {listingType === "ITEM" ? (
            <div>
              <Label htmlFor="condition">
                Estado
                <Req />
              </Label>
              <StarRatingInput
                id="condition"
                value={condition}
                onChange={(c) => {
                  setCondition(c);
                  clearError("condition");
                }}
              />
              <FieldError id="condition-error" message={fieldErrors.condition} />
            </div>
          ) : (
            <div>
              <Label htmlFor="duration">
                Duración (minutos)
                <Req />
              </Label>
              <Input
                id="duration"
                type="number"
                min={15}
                step={15}
                required
                value={durationMinutes}
                onChange={(e) => {
                  setDurationMinutes(Number(e.target.value));
                  clearError("duration");
                }}
                {...invalidProps("duration", fieldErrors)}
              />
              <FieldError id="duration-error" message={fieldErrors.duration} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="country">
              País
              <Req />
            </Label>
            <div className="relative">
              <Select
                id="country"
                required
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  clearError("country");
                }}
                className={country ? "pl-10" : undefined}
                {...invalidProps("country", fieldErrors)}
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
            <FieldError id="country-error" message={fieldErrors.country} />
          </div>
          <div>
            <Label htmlFor="city">
              Ciudad
              <Req />
            </Label>
            <Input
              id="city"
              required
              minLength={2}
              maxLength={80}
              placeholder="Escribe tu ciudad"
              list="city-suggestions"
              autoComplete="address-level2"
              value={cityName}
              onChange={(e) => {
                setCityName(e.target.value);
                clearError("city");
              }}
              {...invalidProps("city", fieldErrors)}
            />
            <FieldError id="city-error" message={fieldErrors.city} />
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
          </div>
          {needsPointsValue && (
            <div className="mt-3">
              <Label htmlFor="pointsValue">
                Valor estimado en puntos
                <Req />
              </Label>
              <Input
                id="pointsValue"
                type="number"
                min={1}
                value={pointsValue}
                onChange={(e) => {
                  setPointsValue(e.target.value === "" ? "" : Number(e.target.value));
                  clearError("pointsValue");
                }}
                {...invalidProps("pointsValue", fieldErrors)}
              />
              <FieldError id="pointsValue-error" message={fieldErrors.pointsValue} />
            </div>
          )}
        </div>

        <div>
          <Label htmlFor="photo">
            {isEditing ? (
              "Foto (elige otra solo si quieres cambiarla)"
            ) : (
              <>
                Foto (solo una)
                <Req />
              </>
            )}
          </Label>
          <div className="flex items-center gap-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Vista previa de la foto"
                className="h-20 w-20 shrink-0 rounded-xl border border-white/10 object-cover"
              />
            ) : (
              currentPhotoUrl && (
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10">
                  <ListingImage src={currentPhotoUrl} alt="Foto actual" />
                </div>
              )
            )}
            <input
              id="photo"
              type="file"
              accept="image/*"
              onChange={(e) => {
                clearError("photo");
                void handlePhotoChange(e);
              }}
              {...invalidProps("photo", fieldErrors)}
              className="block w-full text-sm text-neutral-400 file:mr-3 file:rounded-full file:border-0 file:bg-brand-400 file:px-4 file:py-2 file:text-sm file:font-medium file:text-ink-950 hover:file:bg-brand-300"
            />
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            {preparingPhoto
              ? "Preparando la foto..."
              : "JPG, PNG o WEBP. Si pesa más de 2MB la reducimos automáticamente."}
          </p>
          {fileError && <p className="mt-1 text-sm text-red-400">{fileError}</p>}
          <FieldError id="photo-error" message={fieldErrors.photo} />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button type="submit" disabled={loading || preparingPhoto}>
          {loading ? (isEditing ? "Guardando..." : "Publicando...") : isEditing ? "Guardar cambios" : "Publicar"}
        </Button>
      </form>
    </motion.div>
  );
}
