import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Package, CreditCard, ShoppingBag, MessageCircle } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

export function HowToOrder({ page = false }: { page?: boolean }) {
  const Heading = page ? "h1" : "h2";
  return (
    <section
      id="como-pedir"
      className="store-section mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24"
    >
      <p className="mb-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Fácil. Directo. A tu manera.
      </p>
      <Heading className="text-5xl leading-none sm:text-7xl">Cómo pedir</Heading>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          {
            icon: ShoppingBag,
            title: "Elige tus prendas",
            text: "Explora el catálogo, selecciona tu talla y agrega tus favoritos al carrito.",
          },
          {
            icon: CreditCard,
            title: "Completa tu pago",
            text: "Crea tu cuenta o inicia sesión, revisa tu pedido, completa tus datos de envío y paga por Pago Móvil, Zelle o transferencia. Adjunta el comprobante.",
          },
          {
            icon: Package,
            title: "Coordinamos tu envío",
            text: "Tu pedido queda pendiente de revisión del pago. Consulta por WhatsApp los detalles de envío antes de pagar.",
          },
        ].map(({ icon: Icon, title, text }, i) => (
          <article key={title} className="rounded-2xl border border-border p-6">
            <div className="flex items-center justify-between">
              <Icon className="size-6" />
              <span className="text-xs text-muted-foreground">0{i + 1}</span>
            </div>
            <h3 className="mt-8 text-xl font-bold tracking-tight">{title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </article>
        ))}
      </div>
      <Link
        to="/catalogo"
        className="mt-8 inline-flex items-center gap-6 rounded-full bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground"
      >
        Explorar catálogo <ArrowUpRight className="size-4" />
      </Link>
    </section>
  );
}

export function ShippingGuide({ page = false }: { page?: boolean }) {
  const settings = useSettings();
  const Heading = page ? "h1" : "h2";
  return (
    <section id="envios" className="store-section border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="mb-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          De nuestra tienda a tus manos
        </p>
        <Heading className="text-5xl leading-none sm:text-7xl">Envíos</Heading>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-border bg-background p-7">
            <Package className="size-7" />
            <p className="mt-7 text-xs uppercase tracking-widest text-muted-foreground">
              Agencia de envío
            </p>
            <h3 className="mt-2 text-3xl font-bold">
              {settings.shippingCarrier || "Consulta disponibilidad"}
            </h3>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {settings.shippingDetails}
            </p>
          </article>
          <article className="rounded-2xl border border-border bg-background p-7">
            <MessageCircle className="size-7" />
            <h3 className="mt-7 text-2xl font-bold">Antes de pagar</h3>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Confirma con nosotros tu destino, la agencia de recepción y el costo de envío. Así
              tendrás toda la información antes de completar tu compra.
            </p>
            {settings.whatsappNumber && (
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-3 rounded-full border border-foreground px-5 py-3 text-sm font-semibold"
              >
                Consultar envío <ArrowUpRight className="size-4" />
              </a>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

export function WhatsAppContact() {
  const { whatsappNumber } = useSettings();
  if (!whatsappNumber) return null;
  return (
    <a
      href={`https://wa.me/${whatsappNumber.replace(/\D/g, "")}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg"
    >
      <MessageCircle className="size-5" />
      <span>WhatsApp</span>
    </a>
  );
}
