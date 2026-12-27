import { Link } from "@tanstack/react-router";
import { useSettings } from "@/hooks/useSettings";

export function SiteFooter() {
  const { brandName, brandTagline } = useSettings();
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div>
          <p className="font-display text-2xl">{brandName}</p>
          <p className="mt-2 text-sm text-muted-foreground">{brandTagline}</p>
        </div>
        <nav className="flex gap-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Inicio
          </Link>
          <Link to="/catalogo" className="hover:text-foreground">
            Catálogo
          </Link>
          <Link to="/admin" className="hover:text-foreground">
            Administración
          </Link>
        </nav>
      </div>
    </footer>
  );
}
