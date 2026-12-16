export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-white/10 bg-ink-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-neutral-300">Truequesweb — Dale una segunda vida a tus objetos.</p>
        <p>
          © {year}{" "}
          <a
            href="https://geekqa.net"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-300 hover:underline"
          >
            geekqa.net
          </a>{" "}
          · Sitio de prácticas para cursos de Udemy
        </p>
      </div>
    </footer>
  );
}
