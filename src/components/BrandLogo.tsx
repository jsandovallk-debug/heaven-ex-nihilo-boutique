import logo from "@/assets/heaven-logo.png.asset.json";
import { useSettings } from "@/hooks/useSettings";
import { imageUrl } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { pickHeroLogo } from "@/lib/site-content";

/** The store logo: the one uploaded in Ajustes, or the original brand logo. */
export function BrandLogo({ className, lazy = false, cover = false }: { className?: string; lazy?: boolean; cover?: boolean }) {
  const { brandName, site } = useSettings();
  const custom = cover ? pickHeroLogo(site) : site.appearance.logo;
  if (cover && !site.hero.logoEnabled) return null;
  return (
    <img
      src={custom ? imageUrl(custom.path) : logo.url}
      alt={cover ? `${brandName} · logo de portada` : brandName}
      width={custom?.width ?? 526}
      height={custom?.height ?? 166}
      loading={lazy ? "lazy" : "eager"}
      fetchPriority={cover ? "high" : "auto"}
      className={cn("brand-logo h-auto", site.theme.invertLogo && "brand-logo-inverse", className)}
    />
  );
}
