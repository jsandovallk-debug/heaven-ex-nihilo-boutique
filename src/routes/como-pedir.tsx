import { createFileRoute } from "@tanstack/react-router";
import { HowToOrder } from "@/components/StoreGuide";
export const Route = createFileRoute("/como-pedir")({
  head: () => ({ meta: [{ title: "Cómo pedir — Heaven Ex Nihilo" }, { name: "description", content: "Descubre cómo elegir tus prendas y pagar con comprobante en Heaven Ex Nihilo." }, { property: "og:title", content: "Cómo pedir — Heaven Ex Nihilo" }, { property: "og:description", content: "Descubre cómo elegir tus prendas y pagar con comprobante en Heaven Ex Nihilo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <HowToOrder page />,
});
