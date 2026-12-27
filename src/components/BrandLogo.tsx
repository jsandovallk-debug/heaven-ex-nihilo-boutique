import logo from "@/assets/heaven-logo.png.asset.json";
import { useSettings } from "@/hooks/useSettings";
import { imageUrl } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** The store logo: the one uploaded in Ajustes, or the original brand logo. */
export function BrandLogo({ className, lazy = false }: { className?: string; lazy?: boolean }) {
  const { brandName, site } = useSettings();
  const custom = site.appearance.logo;
  return (
    <img
      src={custom ? imageUrl(custom.path) : logo.url}
      alt={brandName}
      width={custom?.width ?? 526}
      height={custom?.height ?? 166}
      loading={lazy ? "lazy" : "eager"}
      className={cn("brand-logo h-auto", className)}
    />
  );
}
