import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Catch-all para servir el SPA de React (frontend/dist copiado a public/ en el
// build de producción). Las rutas /api/* viven en app/api/ y no pasan por aquí;
// los archivos estáticos bajo public/ (assets/*) los sirve Next.js antes de
// llegar a esta ruta. Esto solo entra en juego cuando alguien navega
// directamente a una ruta del cliente (ej. /catalogo/123) y hace falta
// devolver siempre el mismo index.html para que React Router la resuelva.
const INDEX_HTML_PATH = path.join(process.cwd(), "public", "index.html");

export async function GET() {
  try {
    const html = await readFile(INDEX_HTML_PATH, "utf-8");
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch {
    return NextResponse.json(
      { error: "Frontend no compilado todavía (falta copiar frontend/dist a public/)" },
      { status: 404 }
    );
  }
}
