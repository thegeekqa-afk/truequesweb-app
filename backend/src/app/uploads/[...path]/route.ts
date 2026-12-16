import { readFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_MIME_BY_EXT, UPLOADS_ROOT } from "@/lib/uploads";

// Sirve las fotos subidas desde UPLOADS_ROOT (fuera de public/, ver
// lib/uploads.ts). Solo acepta nombres simples con extensión de imagen
// permitida y nunca sale de UPLOADS_ROOT.
const SAFE_SEGMENT = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9]+)?$/;

function notFound() {
  return new Response("Not found", { status: 404 });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  if (!segments?.length || !segments.every((s) => SAFE_SEGMENT.test(s))) return notFound();

  const ext = segments[segments.length - 1].split(".").pop()?.toLowerCase() ?? "";
  const contentType = IMAGE_MIME_BY_EXT[ext];
  if (!contentType) return notFound();

  const root = path.resolve(UPLOADS_ROOT);
  const filePath = path.resolve(root, ...segments);
  if (!filePath.startsWith(root + path.sep)) return notFound();

  try {
    const data = await readFile(filePath);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        // Los nombres son UUID únicos: el contenido nunca cambia.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return notFound();
  }
}
