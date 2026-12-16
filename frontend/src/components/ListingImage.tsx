import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Foto de una publicación con respaldo: si no hay URL o la imagen no carga,
 * muestra un marcador en vez de un ícono de imagen rota.
 */
export function ListingImage({
  src,
  alt,
  className,
  iconClassName,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  iconClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div className={cn("flex h-full w-full items-center justify-center bg-ink-700 text-neutral-600", className)}>
        <ImageOff className={cn("h-8 w-8", iconClassName)} aria-label="Sin foto" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
