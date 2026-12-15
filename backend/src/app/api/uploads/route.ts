import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "listings");

export async function POST(request: Request) {
  try {
    requireAuth(request);

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Falta el campo 'file'");
    }
    if (!file.type.startsWith("image/")) {
      return jsonError("Tipo de imagen no soportado (usa jpg, png o webp)");
    }
    if (file.size > MAX_SIZE_BYTES) {
      return jsonError("La imagen supera los 2MB");
    }

    const ext = file.name.includes(".") ? file.name.split(".").pop() : "png";

    await mkdir(UPLOAD_DIR, { recursive: true });
    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(UPLOAD_DIR, filename), buffer);

    // En dev queda relativa y el proxy de Vite la resuelve contra el backend.
    // En producción (frontend y backend en dominios separados) se antepone
    // PUBLIC_BACKEND_URL para que la imagen cargue desde el dominio correcto.
    const base = process.env.PUBLIC_BACKEND_URL ?? "";
    return NextResponse.json({ url: `${base}/uploads/listings/${filename}` }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
