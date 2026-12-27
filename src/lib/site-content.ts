import type { Product } from "./catalog";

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
export interface SiteContent {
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
  footer: { text: string; copyright: string; instagram: string; tiktok: string; facebook: string };
}

export const MAX_STEPS = 6;
export const MAX_MESSAGES = 8;
export const MAX_SLIDES = 10;
export const SLIDE_SECONDS = [3, 4, 5, 6, 8, 10] as const;

export const DEFAULT_SITE_CONTENT: SiteContent = {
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
        text: "Crea tu cuenta o inicia sesión, revisa tu pedido, completa tus datos de envío y paga por Pago Móvil, Zelle o transferencia. Adjunta el comprobante.",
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
  footer: { text: "Tienda en línea", copyright: "", instagram: "", tiktok: "", facebook: "" },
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

/** Only https links are ever rendered, so a saved value can never run code in the page. */
export function isSafeLink(value: string): boolean {
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}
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
    },
  };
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
