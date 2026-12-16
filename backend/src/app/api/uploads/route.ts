import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { IMAGE_EXT_BY_MIME, LISTING_UPLOADS_DIR } from "@/lib/uploads";

const MAX_SIZE_BYTES = 2 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    requireAuth(request);

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Falta el campo 'file'");
    }
    const ext = IMAGE_EXT_BY_MIME[file.type];
    if (!ext) {
      return jsonError("Tipo de imagen no soportado (usa jpg, png o webp)");
    }
    if (file.size > MAX_SIZE_BYTES) {
      return jsonError("La imagen supera los 2MB");
    }

    await mkdir(LISTING_UPLOADS_DIR, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(LISTING_UPLOADS_DIR, filename), buffer);

    // En dev queda relativa y el proxy de Vite la resuelve contra el backend.
    // En producción (frontend y backend en dominios separados) se antepone
    // PUBLIC_BACKEND_URL para que la imagen cargue desde el dominio correcto.
    const base = process.env.PUBLIC_BACKEND_URL ?? "";
    return NextResponse.json({ url: `${base}/uploads/listings/${filename}` }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
