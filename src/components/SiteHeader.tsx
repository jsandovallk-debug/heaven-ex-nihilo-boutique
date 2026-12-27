import { Link } from "@tanstack/react-router";
import { useSettings } from "@/hooks/useSettings";
import { CartDrawer } from "@/components/CartDrawer";

export function SiteHeader() {
  const { brandName } = useSettings();
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-8">
          <Link to="/" className="truncate font-display text-xl tracking-wide sm:text-2xl">
            {brandName}
          </Link>
          <nav className="hidden items-center gap-6 text-xs uppercase tracking-[0.2em] text-muted-foreground sm:flex">
            <Link
              to="/"
              activeOptions={{ exact: true }}
              activeProps={{ className: "text-foreground" }}
              className="transition-colors hover:text-foreground"
            >
              Inicio
            </Link>
            <Link
              to="/catalogo"
              activeProps={{ className: "text-foreground" }}
              className="transition-colors hover:text-foreground"
            >
              Catálogo
            </Link>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            to="/catalogo"
            className="text-xs uppercase tracking-[0.2em] text-muted-foreground sm:hidden"
          >
            Catálogo
          </Link>
          <CartDrawer />
        </div>
      </div>
    </header>
  );
}
