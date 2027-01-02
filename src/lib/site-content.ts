import { DEFAULT_DELIVERY, parseDelivery, deliveryProblem, type DeliverySettings } from "./delivery";
import type { Product } from "./catalog";
import { parseSizeTable, type SizeTable } from "./size-guide";
import {
  DEFAULT_CATALOG_VIEW, DEFAULT_NAV, DEFAULT_ORDER_TEXTS, DEFAULT_PRICE_STYLE, DEFAULT_SEO, DEFAULT_THEME,
  DEFAULT_WHATSAPP, DEFAULT_WORKSHOP_PAGE, DEFAULT_WORKSHOP_RULES, cleanPrefix, isSafeLink, parseCatalogView, themeProblem,
  parseExtraLinks, parseNav, parseOrderTexts, parsePriceStyle, parseSeo, parseTheme, parseWhatsApp,
  parseWorkshopPage, parseWorkshopRules, type CatalogView, type ExtraLink, type OrderTexts,
  type PriceStyle, type SiteNav, type SiteSeo, type SiteTheme, type WhatsAppTexts, type WorkshopPage,
  type WorkshopRules,
} from "./site-extras";

export { isSafeLink };

// Editable storefront texts and appearance, stored as one JSON value in store_settings.site_content.
// parseSiteContent is the only reader: anything missing or invalid falls back to the defaults below.

export interface StepText {
  title: string;
  text: string;
}
export interface HeroStat {
  value: string;
  label: string;
}
export interface SiteLogo {
  path: string;
  width: number;
  height: number;
}
export interface HeroPhotoRef {
  productId: string;
  path: string;
}
export interface LegalDocument {
  enabled: boolean;
  label: string;
  title: string;
  effectiveDate: string;
  body: string;
}
export const LEGAL_KEYS = ["terms", "privacy", "notice"] as const;
export type LegalKey = (typeof LEGAL_KEYS)[number];
export const MAX_LEGAL_BODY = 12000;
export interface SiteContent {
  delivery: DeliverySettings;
  hero: {
    logo: SiteLogo | null;
    logoEnabled: boolean;
    logoSize: "small" | "medium" | "large";
    headline: string;
    primaryLabel: string;
    secondaryLabel: string;
    stats: [HeroStat, HeroStat, HeroStat];
    featuredProductId: string | null;
    /** Garments whose first photo takes turns on the cover; empty shows only the featured one. */
    slides: string[];
    /** null preserves older garment selections; an array selects exact photos. */
    photos: HeroPhotoRef[] | null;
    slideSeconds: number;
  };
  announcement: { enabled: boolean; messages: string[] };
  appearance: { logo: SiteLogo | null; corners: "rounded" | "square"; barStyle: "dark" | "light" };
  catalog: { eyebrow: string; title: string };
  workshop: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    text: string;
    buttonLabel: string;
    steps: string[];
  };
  howToOrder: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    buttonLabel: string;
    steps: StepText[];
  };
  shipping: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    adviceTitle: string;
    adviceText: string;
    buttonLabel: string;
  };
  footer: { text: string; copyright: string; instagram: string; tiktok: string; facebook: string; links: ExtraLink[] };
  legal: Record<LegalKey, LegalDocument>;
  theme: SiteTheme;
  nav: SiteNav;
  catalogView: CatalogView;
  orders: OrderTexts;
  whatsapp: WhatsAppTexts;
  price: PriceStyle;
  workshopRules: WorkshopRules;
  workshopPage: WorkshopPage;
  seo: SiteSeo;
  about: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    body: string;
    pillarsTitle: string;
    pillars: StepText[];
    buttonLabel: string;
    buttonTarget: "catalog" | "whatsapp";
  };
  productPage: {
    quantity: boolean;
    careEnabled: boolean;
    careTitle: string;
    careBody: string;
    relatedEnabled: boolean;
    relatedTitle: string;
    relatedCount: RelatedCount;
    sizeGuideEnabled: boolean;
    sizeGuideLabel: string;
    sizeGuideTitle: string;
    sizeGuideNote: string;
    sizeTable: SizeTable;
  };
}

export const RELATED_COUNTS = [2, 3, 4] as const;
export type RelatedCount = (typeof RELATED_COUNTS)[number];

export const MAX_STEPS = 6;
export const MAX_MESSAGES = 8;
export const MAX_SLIDES = 10;
export const SLIDE_SECONDS = [3, 4, 5, 6, 8, 10] as const;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  delivery: DEFAULT_DELIVERY,
  hero: {
    logo: null,
    logoEnabled: true,
    logoSize: "medium",
    headline: "Tu estilo.\nDesde cero.",
    primaryLabel: "Armar mi pedido",
    secondaryLabel: "Personalizar prenda",
    // An empty value in the 2nd and 3rd slots shows the shipping agency and the number of
    // active payment methods, so they follow the rest of the settings.
    stats: [
      { value: "Al detal", label: "Tu selección" },
      { value: "", label: "Envíos" },
      { value: "", label: "Pago local" },
    ],
    featuredProductId: null,
    slides: [],
    photos: null,
    slideSeconds: 5,
  },
  announcement: { enabled: true, messages: ["Explora la colección", "Tu estilo. Tu forma."] },
  appearance: { logo: null, corners: "rounded", barStyle: "dark" },
  catalog: { eyebrow: "Elige. Combina. Hazlo tuyo.", title: "Catálogo" },
  workshop: {
    enabled: true,
    eyebrow: "Hecho por ti. Desde cero.",
    title: "Tu diseño.\nNuestra prenda.",
    text: "Entra al Taller de personalización y convierte tu diseño ya listo en una pieza tuya. Elige una prenda en blanco o una pieza habilitada de la colección.",
    buttonLabel: "Abrir el taller",
    steps: [
      "Elige tu prenda y talla",
      "Sube tu diseño y ajusta la vista previa",
      "Añade al carrito y completa tu pedido",
    ],
  },
  howToOrder: {
    enabled: true,
    eyebrow: "Fácil. Directo. A tu manera.",
    title: "Cómo pedir",
    buttonLabel: "Explorar catálogo",
    steps: [
      {
        title: "Elige tus prendas",
        text: "Explora el catálogo, selecciona tu talla y agrega tus favoritos al carrito.",
      },
      {
        title: "Completa tu pago",
        text: "Crea tu cuenta o inicia sesión, revisa tu pedido, completa tus datos de envío y elige uno de los métodos de pago habilitados. Adjunta el comprobante.",
      },
      {
        title: "Coordinamos tu envío",
        text: "Tu pedido queda pendiente de revisión del pago. Consulta por WhatsApp los detalles de envío antes de pagar.",
      },
    ],
  },
  shipping: {
    enabled: true,
    eyebrow: "De nuestra tienda a tus manos",
    title: "Envíos",
    adviceTitle: "Antes de pagar",
    adviceText:
      "Confirma con nosotros tu destino, la agencia de recepción y el costo de envío. Así tendrás toda la información antes de completar tu compra.",
    buttonLabel: "Consultar envío",
  },
  footer: { text: "Tienda en línea", copyright: "", instagram: "", tiktok: "", facebook: "", links: [] },
  theme: DEFAULT_THEME,
  nav: DEFAULT_NAV,
  catalogView: DEFAULT_CATALOG_VIEW,
  orders: DEFAULT_ORDER_TEXTS,
  whatsapp: DEFAULT_WHATSAPP,
  price: DEFAULT_PRICE_STYLE,
  workshopRules: DEFAULT_WORKSHOP_RULES,
  workshopPage: DEFAULT_WORKSHOP_PAGE,
  seo: DEFAULT_SEO,
  about: {
    enabled: true,
    eyebrow: "De Venezuela. Con propósito.",
    title: "Quiénes somos",
    body: "Somos una marca venezolana, hecha con propósito por venezolanos. En Heaven Ex Nihilo, el streetwear es nuestra forma de expresar identidad y crear con sentido.\n\nNuestro compromiso es ofrecerte los más altos estándares de calidad, atención y precio. Una propuesta que une lo que llevas puesto con la experiencia de elegirlo: prendas con identidad, atención cercana y valor en cada compra.",
    pillarsTitle: "Nuestro compromiso",
    pillars: [
      { title: "Calidad", text: "Los más altos estándares como parte de nuestro propósito." },
      { title: "Atención", text: "Un trato cercano, de venezolanos para ti." },
      { title: "Precio", text: "Valor en cada compra, sin perder de vista lo que importa." },
    ],
    buttonLabel: "Explorar catálogo",
    buttonTarget: "catalog",
  },
  productPage: {
    quantity: true,
    careEnabled: true,
    careTitle: "Cuidado de la prenda",
    careBody: "Lava con agua fría y colores similares, con la prenda al revés.\nNo uses cloro ni blanqueador.\nSeca a la sombra y evita la secadora.\nNo planches directamente sobre el estampado.",
    relatedEnabled: true,
    relatedTitle: "También te puede interesar",
    relatedCount: 4,
    sizeGuideEnabled: true,
    sizeGuideLabel: "Guía de tallas",
    sizeGuideTitle: "Guía de tallas",
    sizeGuideNote: "Medidas de la prenda en plano, en centímetros. Pueden variar entre 1 y 2 cm.\nCompara con una prenda tuya que te quede bien.",
    sizeTable: {
      columns: ["Talla", "Pecho (cm)", "Largo (cm)", "Hombro (cm)"],
      rows: [
        ["S", "54", "70", "50"],
        ["M", "57", "72", "52"],
        ["L", "60", "74", "54"],
        ["XL", "63", "76", "56"],
      ],
    },
  },
  legal: {
    terms: {
      enabled: true,
      label: "Términos de venta",
      title: "Términos y condiciones de venta",
      effectiveDate: "",
      body: `1. Nuestra tienda
{marca} ofrece prendas y personalización a través de esta web. Para consultas sobre tu compra, utiliza el contacto oficial de la tienda.

2. Cómo hacer un pedido
Elige la prenda, el color y la talla disponibles. Puedes explorar y armar tu carrito sin iniciar sesión; para finalizar la compra necesitas una cuenta. Antes de registrar el pedido se vuelven a comprobar los precios y las existencias.

3. Precios y pagos
Los precios se muestran en dólares y, cuando hay una tasa disponible, con su referencia en bolívares. La referencia utiliza la tasa vigente indicada en la tienda. Revisa el importe y los métodos de pago habilitados al finalizar tu compra. Adjunta el comprobante: el pedido queda pendiente de revisión del pago.

4. Envíos
Confirma el destino, la oficina de recepción y el costo del envío antes de pagar. Consulta las condiciones vigentes en la sección Envíos o con la tienda. No se garantiza un plazo de entrega sin confirmarlo previamente.

5. Cambios, defectos y errores
Si recibes una prenda defectuosa o distinta de la solicitada, contacta a la tienda con el número de pedido y fotos del problema para revisar tu caso. Las condiciones específicas de cambios deben confirmarse con la tienda. Este texto no limita los derechos que te reconozca la legislación aplicable.

6. Personalización
Revisa los archivos y la ubicación del diseño antes de confirmar. Los recargos se indican en el Taller y en el resumen de compra. Utiliza únicamente diseños propios o que tengas autorización para reproducir.

7. Consultas
Puedes consultar el estado del pedido en Mi cuenta y comunicarte con la tienda para resolver cualquier duda.`,
    },
    privacy: {
      enabled: true,
      label: "Privacidad",
      title: "Política de privacidad",
      effectiveDate: "",
      body: `1. Contacto
Para consultas sobre los datos de tu cuenta o tus pedidos en {marca}, utiliza el contacto oficial de la tienda.

2. Datos utilizados en la compra
La web guarda información de la cuenta y los datos que facilitas para tus pedidos: nombre, correo, teléfono, cédula, destino, dirección y oficina de recepción, cuando corresponda. También guarda el detalle del pedido y el comprobante de pago. El Taller guarda los archivos de diseño que subes y su ubicación en la prenda.

3. Para qué se utilizan
Estos datos permiten gestionar tu cuenta, revisar el pago, preparar la compra, coordinar el envío y atender consultas sobre el pedido.

4. Acceso a pedidos y archivos
El área Mi cuenta requiere iniciar sesión para consultar tus compras. La administración de la tienda utiliza la información necesaria para gestionar los pedidos. Los comprobantes y diseños no forman parte del catálogo público.

5. Navegación y almacenamiento
El carrito se conserva en el navegador del dispositivo. El inicio de sesión también utiliza almacenamiento necesario para mantener la sesión. El sitio registra información sobre visitas, páginas consultadas y clics para conocer el uso de la tienda.

6. Consultas y solicitudes
Contacta a la tienda si necesitas corregir tus datos o solicitar información sobre su conservación o eliminación. La respuesta dependerá de las obligaciones aplicables y del estado de tus pedidos.`,
    },
    notice: {
      enabled: true,
      label: "Aviso legal",
      title: "Aviso legal",
      effectiveDate: "",
      body: `1. Identificación
Titular: HEAVEN EX NIHILO. Esta es la tienda en línea de {marca}. Utiliza los medios de contacto publicados en esta web para consultas sobre la marca, tus pedidos o tus datos.

2. Contenido y diseños
El nombre de la marca, sus logos, fotografías y diseños no deben reproducirse sin la autorización de su titular, salvo los usos permitidos por la legislación aplicable. Los diseños aportados por clientes siguen perteneciendo a sus respectivos titulares.

3. Compras y pagos
Los pedidos se realizan en esta web y los pagos se revisan a partir del comprobante adjunto. Consulta los Términos de venta para conocer el proceso de compra y la Política de privacidad para conocer el uso de tus datos.

4. Contacto oficial
Verifica que los datos de contacto y pago coincidan con los publicados en la tienda. Ante cualquier duda, consulta antes de enviar un pago.`,
    },
  },
};

type Bag = Record<string, unknown>;
const bag = (v: unknown): Bag =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Bag) : {};
/** A text the owner may leave empty. */
const text = (v: unknown, fallback: string, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : fallback;
/** A text the page cannot go without: empty falls back to the default. */
const required = (v: unknown, fallback: string, max: number) => text(v, fallback, max) || fallback;
const flag = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);

const link = (v: unknown) => (typeof v === "string" && isSafeLink(v) ? v.trim().slice(0, 300) : "");

const LOGO_PATH = /^brand\/[\w-]+\.(jpe?g|png|webp)$/i;
function logo(v: unknown): SiteLogo | null {
  const o = bag(v);
  const path = o["path"];
  const width = Number(o["width"]);
  const height = Number(o["height"]);
  if (typeof path !== "string" || !LOGO_PATH.test(path)) return null;
  if (!(width > 0) || !(height > 0)) return null;
  return { path, width: Math.round(width), height: Math.round(height) };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseSiteContent(raw: unknown): SiteContent {
  const d = DEFAULT_SITE_CONTENT;
  const root = bag(raw);
  const hero = bag(root["hero"]);
  const bar = bag(root["announcement"]);
  const look = bag(root["appearance"]);
  const catalog = bag(root["catalog"]);
  const workshop = bag(root["workshop"]);
  const how = bag(root["howToOrder"]);
  const shipping = bag(root["shipping"]);
  const footer = bag(root["footer"]);
  const legal = bag(root["legal"]);
  const about = bag(root["about"]);
  const page = bag(root["productPage"]);
  const legalDocument = (key: LegalKey): LegalDocument => {
    const saved = bag(legal[key]);
    const fallback = d.legal[key];
    const date = text(saved["effectiveDate"], "", 10);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
    return {
      enabled: flag(saved["enabled"], fallback.enabled),
      label: required(saved["label"], fallback.label, 50),
      title: required(saved["title"], fallback.title, 100),
      effectiveDate: validDate ? date : "",
      body: text(saved["body"], fallback.body, MAX_LEGAL_BODY),
    };
  };

  const rawStats = Array.isArray(hero["stats"]) ? (hero["stats"] as unknown[]) : [];
  const stat = (i: 0 | 1 | 2): HeroStat => {
    const o = bag(rawStats[i]);
    return {
      value: text(o["value"], d.hero.stats[i].value, 24),
      label: text(o["label"], d.hero.stats[i].label, 30),
    };
  };
  const featured = hero["featuredProductId"];

  const slides = Array.isArray(hero["slides"])
    ? [...new Set((hero["slides"] as unknown[]).filter((id): id is string => typeof id === "string" && UUID.test(id)))].slice(0, MAX_SLIDES)
    : d.hero.slides;
  const seconds = Number(hero["slideSeconds"]);
  const photos = Array.isArray(hero["photos"])
    ? (hero["photos"] as unknown[]).flatMap((value) => {
        const ref = bag(value);
        const productId = ref["productId"];
        const path = ref["path"];
        return typeof productId === "string" && UUID.test(productId) && typeof path === "string" && path.length > 0 && path.length <= 500
          ? [{ productId, path }] : [];
      }).filter((ref, index, all) => all.findIndex((other) => other.productId === ref.productId && other.path === ref.path) === index).slice(0, MAX_SLIDES)
    : null;

  const messages = Array.isArray(bar["messages"])
    ? (bar["messages"] as unknown[])
        .map((m) => text(m, "", 80))
        .filter(Boolean)
        .slice(0, MAX_MESSAGES)
    : d.announcement.messages;

  const workshopSteps = Array.isArray(workshop["steps"])
    ? (workshop["steps"] as unknown[])
        .map((s) => text(s, "", 120))
        .filter(Boolean)
        .slice(0, MAX_STEPS)
    : d.workshop.steps;

  const howSteps = Array.isArray(how["steps"])
    ? (how["steps"] as unknown[])
        .map((s) => ({ title: text(bag(s)["title"], "", 60), text: text(bag(s)["text"], "", 400) }))
        .filter((s) => s.title)
        .slice(0, MAX_STEPS)
    : d.howToOrder.steps;

  return {
    delivery: parseDelivery(root["delivery"]),
    hero: {
      logo: logo(hero["logo"]),
      logoEnabled: flag(hero["logoEnabled"], d.hero.logoEnabled),
      logoSize: hero["logoSize"] === "small" || hero["logoSize"] === "large" ? hero["logoSize"] : "medium",
      headline: required(hero["headline"], d.hero.headline, 80),
      primaryLabel: required(hero["primaryLabel"], d.hero.primaryLabel, 40),
      secondaryLabel: required(hero["secondaryLabel"], d.hero.secondaryLabel, 40),
      stats: [stat(0), stat(1), stat(2)],
      featuredProductId: typeof featured === "string" && UUID.test(featured) ? featured : null,
      slides,
      photos,
      slideSeconds: Number.isFinite(seconds) && seconds > 0 ? Math.min(15, Math.max(3, Math.round(seconds))) : d.hero.slideSeconds,
    },
    announcement: { enabled: flag(bar["enabled"], d.announcement.enabled), messages },
    appearance: {
      logo: logo(look["logo"]),
      corners: look["corners"] === "square" ? "square" : "rounded",
      barStyle: look["barStyle"] === "light" ? "light" : "dark",
    },
    catalog: {
      eyebrow: text(catalog["eyebrow"], d.catalog.eyebrow, 80),
      title: required(catalog["title"], d.catalog.title, 40),
    },
    workshop: {
      enabled: flag(workshop["enabled"], d.workshop.enabled),
      eyebrow: text(workshop["eyebrow"], d.workshop.eyebrow, 80),
      title: required(workshop["title"], d.workshop.title, 80),
      text: text(workshop["text"], d.workshop.text, 500),
      buttonLabel: required(workshop["buttonLabel"], d.workshop.buttonLabel, 40),
      steps: workshopSteps,
    },
    howToOrder: {
      enabled: flag(how["enabled"], d.howToOrder.enabled),
      eyebrow: text(how["eyebrow"], d.howToOrder.eyebrow, 80),
      title: required(how["title"], d.howToOrder.title, 40),
      buttonLabel: required(how["buttonLabel"], d.howToOrder.buttonLabel, 40),
      steps: howSteps,
    },
    shipping: {
      enabled: flag(shipping["enabled"], d.shipping.enabled),
      eyebrow: text(shipping["eyebrow"], d.shipping.eyebrow, 80),
      title: required(shipping["title"], d.shipping.title, 40),
      adviceTitle: text(shipping["adviceTitle"], d.shipping.adviceTitle, 60),
      adviceText: text(shipping["adviceText"], d.shipping.adviceText, 500),
      buttonLabel: required(shipping["buttonLabel"], d.shipping.buttonLabel, 40),
    },
    footer: {
      text: text(footer["text"], d.footer.text, 120),
      copyright: text(footer["copyright"], d.footer.copyright, 160),
      instagram: link(footer["instagram"]),
      tiktok: link(footer["tiktok"]),
      facebook: link(footer["facebook"]),
      links: parseExtraLinks(footer["links"]),
    },
    legal: { terms: legalDocument("terms"), privacy: legalDocument("privacy"), notice: legalDocument("notice") },
    theme: parseTheme(root["theme"]),
    nav: parseNav(root["nav"]),
    catalogView: parseCatalogView(root["catalogView"]),
    orders: parseOrderTexts(root["orders"]),
    whatsapp: parseWhatsApp(root["whatsapp"]),
    price: parsePriceStyle(root["price"]),
    workshopRules: parseWorkshopRules(root["workshopRules"]),
    workshopPage: parseWorkshopPage(root["workshopPage"]),
    seo: parseSeo(root["seo"]),
    about: {
      enabled: flag(about["enabled"], d.about.enabled),
      eyebrow: text(about["eyebrow"], d.about.eyebrow, 80),
      title: required(about["title"], d.about.title, 80),
      body: text(about["body"], d.about.body, 6000),
      pillarsTitle: text(about["pillarsTitle"], d.about.pillarsTitle, 80),
      pillars: Array.isArray(about["pillars"])
        ? (about["pillars"] as unknown[]).map((v) => ({ title: text(bag(v)["title"], "", 60), text: text(bag(v)["text"], "", 400) })).filter((v) => v.title).slice(0, MAX_STEPS)
        : d.about.pillars,
      buttonLabel: text(about["buttonLabel"], d.about.buttonLabel, 40),
      buttonTarget: about["buttonTarget"] === "whatsapp" ? "whatsapp" : "catalog",
    },
    productPage: {
      quantity: flag(page["quantity"], d.productPage.quantity),
      careEnabled: flag(page["careEnabled"], d.productPage.careEnabled),
      careTitle: required(page["careTitle"], d.productPage.careTitle, 60),
      careBody: text(page["careBody"], d.productPage.careBody, 2000),
      relatedEnabled: flag(page["relatedEnabled"], d.productPage.relatedEnabled),
      relatedTitle: required(page["relatedTitle"], d.productPage.relatedTitle, 60),
      relatedCount: RELATED_COUNTS.find((n) => n === Number(page["relatedCount"])) ?? d.productPage.relatedCount,
      sizeGuideEnabled: flag(page["sizeGuideEnabled"], d.productPage.sizeGuideEnabled),
      sizeGuideLabel: required(page["sizeGuideLabel"], d.productPage.sizeGuideLabel, 40),
      sizeGuideTitle: required(page["sizeGuideTitle"], d.productPage.sizeGuideTitle, 60),
      sizeGuideNote: text(page["sizeGuideNote"], d.productPage.sizeGuideNote, 600),
      sizeTable: parseSizeTable(page["sizeTable"], d.productPage.sizeTable),
    },
  };
}

/** Why the look, links or workshop limits being edited cannot be saved; null when they can. */
export function siteProblem(site: SiteContent): string | null {
  const deliveryError = deliveryProblem(site.delivery);
  if (deliveryError) return deliveryError;
  const colors = themeProblem(site.theme);
  if (colors) return colors;
  if (!cleanPrefix(site.orders.prefix)) return "Escribe las letras que van antes del número de pedido (por ejemplo HVN).";
  if (!isSafeLink(site.orders.trackingUrl)) return "El enlace de rastreo debe ser completo y empezar con https://";
  for (const extra of site.footer.links) {
    if (!extra.label.trim()) return "Escribe el nombre de cada red o enlace adicional, o quítalo.";
    if (!isSafeLink(extra.href)) return `El enlace de ${extra.label.trim()} debe ser completo y empezar con https://`;
  }
  if (site.workshopRules.formats.length === 0) return "Elige al menos un formato de archivo para el taller.";
  if (!(site.workshopRules.sizeMin < site.workshopRules.sizeMax))
    return "En el taller, el tamaño mínimo del diseño debe ser menor que el máximo.";
  if (!site.nav.items.some((item) => item.visible)) return "Deja visible al menos un enlace del menú.";
  return null;
}

/** Only the saved brand and collection logos can be served publicly. */
export function savedLogoPaths(site: SiteContent): string[] {
  return [...new Set([site.appearance.logo?.path, site.hero.logo?.path].filter((path): path is string => Boolean(path)))];
}

/** A collection logo overrides the brand only on the cover. */
export function pickHeroLogo(site: SiteContent): SiteLogo | null {
  return site.hero.logo ?? site.appearance.logo;
}

/** The copyright line: the owner's own text, or the automatic one with the current year. */
export function footerCopyright(site: SiteContent, brandName: string, year: number): string {
  return site.footer.copyright.trim() || `© ${year} ${brandName}. Todos los derechos reservados.`;
}

/** The garment shown on the cover: the one the owner picked, or the first of the catalog. */
export function pickFeatured<T extends { id: string }>(
  products: T[],
  id: string | null,
): T | undefined {
  return products.find((p) => p.id === id) ?? products[0];
}

/** The garments that take turns on the cover: the chosen ones that still exist and have a photo, or the featured one. */
export function pickHeroSlides<T extends { id: string; images: unknown[] }>(
  products: T[],
  hero: Pick<SiteContent["hero"], "slides" | "featuredProductId">,
): T[] {
  const chosen = hero.slides.flatMap((id) => products.filter((p) => p.id === id && p.images.length > 0));
  if (chosen.length > 0) return chosen;
  const featured = pickFeatured(products, hero.featuredProductId);
  return featured && featured.images.length > 0 ? [featured] : [];
}

/** Resolve only photos belonging to the public catalog, preserving the owner's exact order. */
export function pickHeroPhotos(
  products: Product[],
  hero: Pick<SiteContent["hero"], "photos" | "slides" | "featuredProductId">,
) {
  const chosen = hero.photos === null
    ? pickHeroSlides(products, hero).flatMap((product) => product.images[0] ? [{ product, image: product.images[0] }] : [])
    : hero.photos.flatMap((ref) => {
        const product = products.find((p) => p.id === ref.productId);
        const image = product?.images.find((i) => i.path === ref.path);
        return product && image ? [{ product, image }] : [];
      });
  if (chosen.length) return chosen.slice(0, MAX_SLIDES);
  const product = products.find((p) => p.images.length > 0);
  const image = product?.images[0];
  return product && image ? [{ product, image }] : [];
}

/** The About page switch hides its links as well as its public page. */
export function visibleNavItems(site: SiteContent) {
  return site.nav.items.filter((item) => item.visible && (item.key !== "about" || site.about.enabled));
}
