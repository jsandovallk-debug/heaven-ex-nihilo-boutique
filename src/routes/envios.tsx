import { createFileRoute } from "@tanstack/react-router";
import { ShippingGuide } from "@/components/StoreGuide";
export const Route = createFileRoute("/envios")({
  head: () => ({ meta: [{ title: "Envíos — Heaven Ex Nihilo" }, { name: "description", content: "Consulta los envíos por ZOOM y coordina la entrega de tu pedido en Heaven Ex Nihilo." }, { property: "og:title", content: "Envíos — Heaven Ex Nihilo" }, { property: "og:description", content: "Consulta los envíos por ZOOM y coordina la entrega de tu pedido en Heaven Ex Nihilo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <ShippingGuide page />,
});
