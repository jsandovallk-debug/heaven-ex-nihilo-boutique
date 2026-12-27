import { Link } from "@tanstack/react-router";
import { useSettings } from "@/hooks/useSettings";
import logo from "@/assets/heaven-logo.png.asset.json";

export function SiteFooter() {
  const { brandName, brandTagline } = useSettings();
  return (
    <footer className="border-t border-foreground bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-5 py-16 sm:flex-row sm:items-end sm:justify-between sm:px-10">
        <div>
          <img src={logo.url} alt={brandName} width={526} height={166} loading="lazy" className="brand-logo brand-logo-inverse w-60" />
          <p className="mt-6 max-w-sm text-sm text-primary-foreground/65">{brandTagline}</p>
        </div>
        <nav className="flex flex-wrap gap-6 text-[10px] font-medium uppercase tracking-[0.15em] text-primary-foreground/70">
          <Link to="/" className="hover:text-primary-foreground">
            Inicio
          </Link>
          <Link to="/catalogo" className="hover:text-primary-foreground">
            Catálogo
          </Link>
          <Link to="/admin" className="hover:text-primary-foreground">
            Administración
          </Link>
        </nav>
      </div>
      <div className="border-t border-primary-foreground/25 px-5 py-5 text-[10px] uppercase tracking-[0.15em] sm:px-10">{brandName} / Tienda en línea</div>
    </footer>
  );
}
