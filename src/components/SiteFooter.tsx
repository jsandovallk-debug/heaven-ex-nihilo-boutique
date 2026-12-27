import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { BrandLogo } from "@/components/BrandLogo";
import { footerCopyright, LEGAL_KEYS, type LegalKey } from "@/lib/site-content";
import { LegalDocumentDialog } from "@/components/LegalDocumentDialog";

export function SiteFooter() {
  const { brandName, brandTagline, site } = useSettings();
  const [activeDocument, setActiveDocument] = useState<LegalKey | null>(null);
  const social = [
    { label: "Instagram", href: site.footer.instagram },
    { label: "TikTok", href: site.footer.tiktok },
    { label: "Facebook", href: site.footer.facebook },
  ].filter((item) => item.href);
  return (
    <footer className="border-t border-foreground bg-background text-foreground">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-5 py-16 sm:flex-row sm:items-end sm:justify-between sm:px-10">
        <div>
          <BrandLogo lazy className="w-60" />
          <p className="mt-6 max-w-sm text-sm text-muted-foreground">{brandTagline}</p>
          {social.length > 0 && (
            <ul
              aria-label="Redes sociales"
              className="mt-6 flex flex-wrap gap-5 text-xs font-semibold uppercase tracking-[0.15em]"
            >
              {social.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav className="flex flex-wrap gap-6 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            Inicio
          </Link>
          <Link to="/catalogo" className="hover:text-foreground">
            Catálogo
          </Link>
          <Link to="/taller">Taller</Link>
          <Link to="/como-pedir">Cómo pedir</Link>
          <Link to="/envios">Envíos</Link>
          <Link to="/admin" className="hover:text-foreground">
            Administración
          </Link>
        </nav>
      </div>
      <div className="border-t border-border px-5 py-5 sm:px-10">
        <p className="text-[10px] uppercase tracking-[0.15em]">
          {[brandName, site.footer.text].filter(Boolean).join(" / ")}
        </p>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {footerCopyright(site, brandName, new Date().getFullYear())}
        </p>
        <nav aria-label="Información legal" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          {LEGAL_KEYS.filter((key) => site.legal[key].enabled && site.legal[key].body.trim()).map((key) => (
            <button key={key} type="button" onClick={() => setActiveDocument(key)} className="min-h-8 cursor-pointer underline underline-offset-4 hover:text-foreground">
              {site.legal[key].label}
            </button>
          ))}
        </nav>
      </div>
      {activeDocument && <LegalDocumentDialog document={site.legal[activeDocument]} brandName={brandName} open onOpenChange={(open) => { if (!open) setActiveDocument(null); }} />}
    </footer>
  );
}
