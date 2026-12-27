import { visibleNavItems } from "@/lib/site-content";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { BrandLogo } from "@/components/BrandLogo";
import { footerCopyright, LEGAL_KEYS, type LegalKey } from "@/lib/site-content";
import { LegalDocumentDialog } from "@/components/LegalDocumentDialog";
import { NAV_PATHS } from "@/lib/site-extras";
import { cn } from "@/lib/utils";

const FOOTER_TEXT = { small: "text-[10px]", medium: "text-xs", large: "text-sm" } as const;
const FOOTER_LOGO = { small: "w-40", medium: "w-60", large: "w-80" } as const;

export function SiteFooter() {
  const { brandName, brandTagline, site } = useSettings();
  const [activeDocument, setActiveDocument] = useState<LegalKey | null>(null);
  const social = [
    { label: "Instagram", href: site.footer.instagram },
    { label: "TikTok", href: site.footer.tiktok },
    { label: "Facebook", href: site.footer.facebook },
    ...site.footer.links,
  ].filter((item) => item.href);
  const size = FOOTER_TEXT[site.theme.footerSize];
  return (
    <footer className="border-t border-foreground bg-background text-foreground">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-5 py-16 sm:flex-row sm:items-end sm:justify-between sm:px-10">
        <div>
          <BrandLogo lazy className={cn("max-w-full", FOOTER_LOGO[site.theme.footerLogo])} />
          <p className="mt-6 max-w-sm text-sm text-muted-foreground">{brandTagline}</p>
          {social.length > 0 && (
            <ul
              aria-label="Redes sociales"
              className={cn("mt-6 flex flex-wrap gap-5 font-semibold uppercase tracking-[0.15em]", size)}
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
        <nav className={cn("flex flex-wrap gap-6 font-medium uppercase tracking-[0.15em] text-muted-foreground", size)}>
          {visibleNavItems(site).map((item) => (
            <Link key={item.key} to={NAV_PATHS[item.key]} className="hover:text-foreground">
              {item.label}
            </Link>
          ))}
          {site.nav.showAdmin && (
            <Link to="/admin" className="hover:text-foreground">
              Administración
            </Link>
          )}
        </nav>
      </div>
      <div className="border-t border-border px-5 py-5 sm:px-10">
        <p className="text-[10px] uppercase tracking-[0.15em]">
          {[brandName, site.footer.text].filter(Boolean).join(" / ")}
        </p>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {footerCopyright(site, brandName, new Date().getFullYear())}
        </p>
        <nav aria-label="Información legal" className={cn("mt-4 flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground", size)}>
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
