import { prisma } from "@/lib/prisma";
import type { Listing, NotificationType } from "@prisma/client";

export async function createNotification(
  userId: string,
  type: NotificationType,
  message: string,
  link?: string
) {
  await prisma.notification.create({ data: { userId, type, message, link } });
}

/**
 * Igual que createNotification, pero un fallo al notificar no debe tumbar la
 * acción principal (enviar el mensaje, crear la propuesta...): solo se registra.
 */
export async function notify(userId: string, type: NotificationType, message: string, link?: string) {
  try {
    await createNotification(userId, type, message, link);
  } catch (err) {
    console.error(`[notificaciones] no se pudo crear ${type} para ${userId}`, err);
  }
}

/** Recorta un texto para mostrarlo dentro de una notificación. */
export function preview(text: string, max = 80) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

const STOPWORDS = new Set(["de", "la", "el", "un", "una", "para", "con", "en", "y", "o", "los", "las"]);

function titleWords(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-záéíóúñ0-9]+/i)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/**
 * Notificación naive por palabras clave: si el título de un wishlist comparte
 * alguna palabra significativa con el título/descripción de la publicación nueva
 * (y coincide la categoría o la ciudad, cuando el wishlist las especifica),
 * se avisa al dueño del wishlist. No es un buscador semántico, es una heurística simple.
 */
export async function matchWishlistsForNewListing(listing: Listing & { categoryId: string; cityId: string | null }) {
  const candidates = await prisma.wishlistItem.findMany({
    where: { userId: { not: listing.ownerId } },
  });

  const listingWords = new Set([
    ...titleWords(listing.title),
    ...titleWords(listing.description),
  ]);

  for (const item of candidates) {
    if (item.categoryId && item.categoryId !== listing.categoryId) continue;
    if (item.cityId && item.cityId !== listing.cityId) continue;

    const wishWords = titleWords(item.title);
    const overlaps = wishWords.some((w) => listingWords.has(w));
    if (!overlaps) continue;

    await createNotification(
      item.userId,
      "WISHLIST_MATCH",
      `Alguien publicó "${listing.title}", parecido a lo que buscabas: "${item.title}".`,
      `/catalogo/${listing.id}`
    );
  }
}
