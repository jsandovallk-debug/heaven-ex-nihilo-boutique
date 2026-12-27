import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { whatsappLink } from "@/lib/site-extras";

export function AboutSection({ page = false }: { page?: boolean }) {
  const { site, whatsappNumber } = useSettings();
  const { about } = site;
  if (!about.enabled) return null;
  const Heading = page ? "h1" : "h2";
  const buttonClass = "inline-flex max-w-full items-center gap-3 rounded-full bg-primary px-7 py-4 text-sm font-semibold text-primary-foreground";
  return (
    <section id="quienes-somos" aria-labelledby="about-heading" className={page ? "mx-auto max-w-[1440px] px-5 py-16 sm:px-10 sm:py-24" : "store-section mx-auto max-w-6xl border-t border-border px-5 py-16 sm:px-8 sm:py-24"}>
      <div className="grid gap-10 border-b border-foreground pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div className="min-w-0">
          {about.eyebrow && <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{about.eyebrow}</p>}
          <Heading id="about-heading" className="font-display text-5xl font-semibold uppercase leading-none tracking-tight break-words sm:text-7xl">{about.title}</Heading>
        </div>
        <div className="min-w-0 space-y-6 text-base leading-relaxed break-words text-muted-foreground sm:text-lg">
          {about.body.split(/\n\s*\n/).filter((paragraph) => paragraph.trim()).map((paragraph, index) => <p key={index} className="whitespace-pre-line">{paragraph}</p>)}
        </div>
      </div>
      {about.pillars.length > 0 && (
        <section className="py-12 sm:py-16">
          {about.pillarsTitle && <h2 className="mb-8 font-display text-3xl font-semibold uppercase break-words">{about.pillarsTitle}</h2>}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {about.pillars.map((pillar, index) => (
              <div key={index} className="min-w-0 border border-border p-7">
                <span aria-hidden="true" className="text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-6 text-lg font-semibold uppercase break-words">{pillar.title}</h3>
                {pillar.text && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed break-words text-muted-foreground">{pillar.text}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
      {about.buttonLabel && <div className="mt-10">
        {about.buttonTarget === "catalog"
          ? <Link to="/catalogo" className={buttonClass}>{about.buttonLabel}<ArrowUpRight className="size-4 shrink-0" /></Link>
          : whatsappNumber.replace(/\D/g, "") && <a href={whatsappLink(whatsappNumber)} target="_blank" rel="noopener noreferrer" className={buttonClass}>{about.buttonLabel}<ArrowUpRight className="size-4 shrink-0" /></a>}
      </div>}
    </section>
  );
}