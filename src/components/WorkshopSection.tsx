import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
export function WorkshopSection() {
  return (
    <section className="store-section mx-auto max-w-6xl border-t border-border px-5 py-16 sm:px-8 sm:py-24">
      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Hecho por ti. Desde cero.
      </p>
      <div className="mt-5 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-5xl leading-none sm:text-7xl">
            Tu diseño.
            <br />
            Nuestra prenda.
          </h2>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">
            Entra al Taller de personalización y convierte tu diseño ya listo en una pieza tuya.
            Elige una prenda en blanco o una pieza habilitada de la colección.
          </p>
          <Link
            to="/taller"
            className="mt-7 inline-flex items-center gap-5 rounded-full bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground"
          >
            Abrir el taller <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <ol className="divide-y rounded-3xl border px-7">
          {[
            "Elige tu prenda y talla",
            "Sube tu diseño y ajusta la vista previa",
            "Añade al carrito y completa tu pedido",
          ].map((text, i) => (
            <li key={text} className="flex items-center gap-6 py-7">
              <span className="text-3xl text-muted-foreground">0{i + 1}</span>
              <span className="text-sm font-semibold">{text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
