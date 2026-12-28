import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Package, CreditCard, ShoppingBag, MessageCircle } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { whatsappLink } from "@/lib/site-extras";

const STEP_ICONS = [ShoppingBag, CreditCard, Package];

export function HowToOrder({ page = false }: { page?: boolean }) {
  const { howToOrder } = useSettings().site;
  const Heading = page ? "h1" : "h2";
  return (
    <section
      id="como-pedir"
      className="store-section mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24"
    >
      {howToOrder.eyebrow && (
        <p className="mb-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          {howToOrder.eyebrow}
        </p>
      )}
      <Heading className="text-5xl leading-none sm:text-7xl">{howToOrder.title}</Heading>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {howToOrder.steps.map(({ title, text }, i) => {
          const Icon = STEP_ICONS[i % STEP_ICONS.length] ?? Package;
          return (
            <article key={i} className="rounded-2xl border border-border p-6">
              <div className="flex items-center justify-between">
                <Icon className="size-6" />
                <span className="text-xs text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-8 text-xl font-bold tracking-tight">{title}</h3>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {text}
              </p>
            </article>
          );
        })}
      </div>
      <Link
        to="/catalogo"
        className="mt-8 inline-flex items-center gap-6 rounded-full bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground"
      >
        {howToOrder.buttonLabel} <ArrowUpRight className="size-4" />
      </Link>
    </section>
  );
}

export function ShippingGuide({ page = false }: { page?: boolean }) {
  const settings = useSettings();
  const { shipping } = settings.site;
  const Heading = page ? "h1" : "h2";
  return (
    <section id="envios" className="store-section border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        {shipping.eyebrow && (
          <p className="mb-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {shipping.eyebrow}
          </p>
        )}
        <Heading className="text-5xl leading-none sm:text-7xl">{shipping.title}</Heading>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-border bg-background p-7">
            <Package className="size-7" />
            <p className="mt-7 text-xs uppercase tracking-widest text-muted-foreground">
              Agencia de envío
            </p>
            <h3 className="mt-2 text-3xl font-bold">
              {settings.site.delivery.carriers.filter((c) => c.enabled).map((c) => c.name).join(" · ") || (settings.site.delivery.homeEnabled ? settings.site.delivery.homeLabel : "Consulta disponibilidad")}
            </h3>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {settings.shippingDetails}
            </p>
          </article>
          <article className="rounded-2xl border border-border bg-background p-7">
            <MessageCircle className="size-7" />
            {shipping.adviceTitle && (
              <h3 className="mt-7 text-2xl font-bold">{shipping.adviceTitle}</h3>
            )}
            {shipping.adviceText && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {shipping.adviceText}
              </p>
            )}
            {settings.whatsappNumber && (
              <a
                href={whatsappLink(settings.whatsappNumber, settings.site.whatsapp.shippingMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-3 rounded-full border border-foreground px-5 py-3 text-sm font-semibold"
              >
                {shipping.buttonLabel} <ArrowUpRight className="size-4" />
              </a>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

export function WhatsAppContact() {
  const { whatsappNumber, site } = useSettings();
  if (!whatsappNumber || !site.whatsapp.floating) return null;
  return (
    <a
      href={whatsappLink(whatsappNumber, site.whatsapp.floatingMessage)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg"
    >
      <MessageCircle className="size-5" />
      <span>{site.whatsapp.floatingLabel}</span>
    </a>
  );
}
