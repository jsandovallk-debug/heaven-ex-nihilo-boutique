// The look, menu, catalog view, order texts, workshop rules and share texts the owner edits in
// Ajustes. They are part of store_settings.site_content and are read only through
// parseSiteContent, which calls the parsers below: a bad saved value falls back to its default.

type Bag = Record<string, unknown>;
const bag = (v: unknown): Bag =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Bag) : {};
const text = (v: unknown, fallback: string, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : fallback;
const required = (v: unknown, fallback: string, max: number) => text(v, fallback, max) || fallback;
const flag = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;
const whole = (v: unknown, fallback: number, min: number, max: number) => {
  const n = Number(v);
  return typeof v !== "boolean" && v != null && v !== "" && Number.isFinite(n)
    ? Math.min(max, Math.max(min, Math.round(n)))
    : fallback;
};

/** Only https links are ever rendered, so a saved value can never run code in the page. */
export function isSafeLink(value: string): boolean {
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

// ───────── Look: colors, fonts and sizes ─────────

export const SIZES = ["small", "medium", "large"] as const;
export type Size3 = (typeof SIZES)[number];

export const FONTS = {
  "space-grotesk": { label: "Space Grotesk", css: '"Space Grotesk"', google: "Space+Grotesk" },
  inter: { label: "Inter", css: '"Inter"', google: "Inter" },
  montserrat: { label: "Montserrat", css: '"Montserrat"', google: "Montserrat" },
  poppins: { label: "Poppins", css: '"Poppins"', google: "Poppins" },
  archivo: { label: "Archivo", css: '"Archivo"', google: "Archivo" },
  "dm-sans": { label: "DM Sans", css: '"DM Sans"', google: "DM+Sans" },
  oswald: { label: "Oswald (condensada)", css: '"Oswald"', google: "Oswald" },
  playfair: { label: "Playfair Display (con serifa)", css: '"Playfair Display"', google: "Playfair+Display" },
} as const;
export type FontKey = keyof typeof FONTS;
export const FONT_KEYS = Object.keys(FONTS) as FontKey[];

export interface SiteTheme {
  mode: "light" | "dark";
  /** "#rrggbb", or empty to use the color of the chosen mode. */
  background: string;
  text: string;
  button: string;
  border: string;
  invertLogo: boolean;
  fontBody: FontKey;
  fontHeading: FontKey;
  navSize: Size3;
  headingSize: Size3;
  footerSize: Size3;
  headerLogo: Size3;
  footerLogo: Size3;
  barSpeed: "slow" | "normal" | "fast";
  separator: string;
}

export const DEFAULT_THEME: SiteTheme = {
  mode: "light",
  background: "",
  text: "",
  button: "",
  border: "",
  invertLogo: false,
  fontBody: "space-grotesk",
  fontHeading: "space-grotesk",
  navSize: "medium",
  headingSize: "medium",
  footerSize: "medium",
  headerLogo: "medium",
  footerLogo: "medium",
  barSpeed: "normal",
  separator: "✦",
};

export const MODE_COLORS = {
  light: { background: "#ffffff", text: "#0b0b0b", border: "#c4c4c4" },
  dark: { background: "#0b0b0b", text: "#f5f5f5", border: "#3d3d3d" },
} as const;

const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v: unknown) => (typeof v === "string" && HEX.test(v.trim()) ? v.trim().toLowerCase() : "");

function linear(color: string): [number, number, number] {
  const n = parseInt(color.slice(1), 16);
  const c = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)];
}
function luminance(color: string): number {
  const [r, g, b] = linear(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** How readable one color is over another: 1 is identical, 21 is black on white. */
export function contrast(a: string, b: string): number {
  if (!HEX.test(a) || !HEX.test(b)) return 1;
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
/** The design tokens are written in oklch, so chosen colors are converted to it. */
export function hexToOklch(color: string): string {
  const [r, g, b] = linear(color);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  const H = C < 0.0005 ? 0 : (Math.atan2(B, A) * 180) / Math.PI;
  return `oklch(${L.toFixed(4)} ${C.toFixed(4)} ${(H < 0 ? H + 360 : H).toFixed(2)})`;
}

export const MIN_TEXT_CONTRAST = 4.5;
export const MIN_BUTTON_CONTRAST = 3;

export interface Palette {
  background: string;
  text: string;
  button: string;
  buttonText: string;
  border: string;
  dark: boolean;
}
/** The colors in use: the owner's, or those of the chosen mode. */
export function resolvePalette(theme: SiteTheme): Palette {
  const base = MODE_COLORS[theme.mode];
  const background = theme.background || base.background;
  const textColor = theme.text || base.text;
  const button = theme.button || textColor;
  return {
    background,
    text: textColor,
    button,
    buttonText: luminance(button) > 0.4 ? "#0b0b0b" : "#ffffff",
    border: theme.border || base.border,
    dark: luminance(background) < 0.2,
  };
}

/** Why a color choice cannot be saved, in the owner's words; null when it is readable. */
export function themeProblem(theme: SiteTheme): string | null {
  const p = resolvePalette(theme);
  if (contrast(p.text, p.background) < MIN_TEXT_CONTRAST)
    return "El color del texto se confunde con el del fondo. Elige colores con más contraste.";
  if (contrast(p.button, p.background) < MIN_BUTTON_CONTRAST)
    return "El color de los botones se confunde con el del fondo. Elige colores con más contraste.";
  return null;
}

export function parseTheme(raw: unknown): SiteTheme {
  const o = bag(raw);
  const d = DEFAULT_THEME;
  const theme: SiteTheme = {
    mode: oneOf(o["mode"], ["light", "dark"] as const, d.mode),
    background: hex(o["background"]),
    text: hex(o["text"]),
    button: hex(o["button"]),
    border: hex(o["border"]),
    invertLogo: flag(o["invertLogo"], d.invertLogo),
    fontBody: oneOf(o["fontBody"], FONT_KEYS, d.fontBody),
    fontHeading: oneOf(o["fontHeading"], FONT_KEYS, d.fontHeading),
    navSize: oneOf(o["navSize"], SIZES, d.navSize),
    headingSize: oneOf(o["headingSize"], SIZES, d.headingSize),
    footerSize: oneOf(o["footerSize"], SIZES, d.footerSize),
    headerLogo: oneOf(o["headerLogo"], SIZES, d.headerLogo),
    footerLogo: oneOf(o["footerLogo"], SIZES, d.footerLogo),
    barSpeed: oneOf(o["barSpeed"], ["slow", "normal", "fast"] as const, d.barSpeed),
    separator: text(o["separator"], d.separator, 3),
  };
  // Unreadable colors would lock the owner out of this very panel: drop them.
  let palette = resolvePalette(theme);
  if (contrast(palette.text, palette.background) < MIN_TEXT_CONTRAST) {
    theme.background = "";
    theme.text = "";
    palette = resolvePalette(theme);
  }
  if (contrast(palette.button, palette.background) < MIN_BUTTON_CONTRAST) theme.button = "";
  return theme;
}

const usesDefaultColors = (t: SiteTheme) =>
  t.mode === "light" && !t.background && !t.text && !t.button && !t.border;

/** Google Fonts stylesheet for the chosen families. */
export function fontsHref(theme: Pick<SiteTheme, "fontBody" | "fontHeading">): string {
  const families = [...new Set([theme.fontBody, theme.fontHeading])]
    .map((key) => `family=${FONTS[key].google}:wght@400;500;600;700`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

const HEADING_ZOOM: Record<Size3, string> = { small: "0.88", medium: "1", large: "1.1" };
const BAR_SECONDS = { slow: 52, normal: 32, fast: 18 } as const;

/** Site-wide style rules for the saved look; empty while everything is at its default. */
export function themeCss(theme: SiteTheme): string {
  const rules: string[] = [];
  if (!usesDefaultColors(theme)) {
    const p = resolvePalette(theme);
    const mix = (share: number) => `color-mix(in oklab, var(--background) ${share}%, var(--foreground))`;
    rules.push(
      `:root{color-scheme:${p.dark ? "dark" : "light"};` +
        `--background:${hexToOklch(p.background)};--foreground:${hexToOklch(p.text)};` +
        `--card:var(--background);--card-foreground:var(--foreground);` +
        `--primary:${hexToOklch(p.button)};--primary-foreground:${hexToOklch(p.buttonText)};` +
        `--secondary:${mix(94)};--secondary-foreground:var(--foreground);` +
        `--muted:${mix(94)};--muted-foreground:${mix(38)};` +
        `--accent:${mix(88)};--accent-foreground:var(--foreground);` +
        `--border:${hexToOklch(p.border)};--input:${hexToOklch(p.border)};--ring:var(--foreground)}`,
    );
  }
  const fallback = "ui-sans-serif,system-ui,sans-serif";
  if (theme.fontBody !== DEFAULT_THEME.fontBody) rules.push(`body{font-family:${FONTS[theme.fontBody].css},${fallback}}`);
  if (theme.fontHeading !== theme.fontBody || theme.fontHeading !== DEFAULT_THEME.fontHeading)
    rules.push(`h1,h2,h3,.font-display{font-family:${FONTS[theme.fontHeading].css},${fallback}}`);
  if (theme.headingSize !== "medium") rules.push(`main h1,main h2{zoom:${HEADING_ZOOM[theme.headingSize]}}`);
  if (theme.barSpeed !== "normal") rules.push(`.announcement-track{animation-duration:${BAR_SECONDS[theme.barSpeed]}s}`);
  return rules.join("\n");
}

// ───────── Menu ─────────

export const NAV_KEYS = ["home", "catalog", "workshop", "how", "shipping", "about"] as const;
export type NavKey = (typeof NAV_KEYS)[number];
export const NAV_PATHS = {
  home: "/",
  catalog: "/catalogo",
  workshop: "/taller",
  how: "/como-pedir",
  shipping: "/envios",
  about: "/quienes-somos",
} as const;
const NAV_LABELS: Record<NavKey, string> = {
  home: "Inicio",
  catalog: "Catálogo",
  workshop: "Taller",
  how: "Cómo pedir",
  shipping: "Envíos",
  about: "Quiénes somos",
};
export interface NavItem {
  key: NavKey;
  label: string;
  visible: boolean;
}
export interface SiteNav {
  items: NavItem[];
  showAdmin: boolean;
}
export const DEFAULT_NAV: SiteNav = {
  items: NAV_KEYS.map((key) => ({ key, label: NAV_LABELS[key], visible: true })),
  showAdmin: true,
};

/** Every page stays in the list exactly once, in the owner's order. */
export function parseNav(raw: unknown): SiteNav {
  const o = bag(raw);
  const items: NavItem[] = [];
  for (const value of Array.isArray(o["items"]) ? (o["items"] as unknown[]) : []) {
    const item = bag(value);
    const key = oneOf<NavKey | "">(item["key"], NAV_KEYS, "");
    if (!key || items.some((i) => i.key === key)) continue;
    items.push({ key, label: required(item["label"], NAV_LABELS[key], 24), visible: flag(item["visible"], true) });
  }
  for (const key of NAV_KEYS) {
    if (!items.some((i) => i.key === key)) items.push({ key, label: NAV_LABELS[key], visible: true });
  }
  return { items, showAdmin: flag(o["showAdmin"], DEFAULT_NAV.showAdmin) };
}

export interface ExtraLink {
  label: string;
  href: string;
}
export const MAX_EXTRA_LINKS = 6;
export function parseExtraLinks(raw: unknown): ExtraLink[] {
  return (Array.isArray(raw) ? (raw as unknown[]) : [])
    .map((value) => ({ label: text(bag(value)["label"], "", 30), href: text(bag(value)["href"], "", 300) }))
    .filter((l) => l.label && isSafeLink(l.href))
    .slice(0, MAX_EXTRA_LINKS);
}

// ───────── Catalog view ─────────

export const SORT_VALUES = ["colecciones", "recientes", "precio-menor", "precio-mayor"] as const;
export type SortValue = (typeof SORT_VALUES)[number];
export const FILTER_KEYS = ["search", "collection", "category", "size", "color", "price", "available", "sort"] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];
export interface CatalogView {
  columnsDesktop: 2 | 3 | 4;
  columnsMobile: 1 | 2;
  filters: Record<FilterKey, boolean>;
  defaultSort: SortValue;
  hoverBack: boolean;
  zoom: boolean;
}
export const DEFAULT_CATALOG_VIEW: CatalogView = {
  columnsDesktop: 3,
  columnsMobile: 2,
  filters: { search: true, collection: true, category: true, size: true, color: true, price: true, available: true, sort: true },
  defaultSort: "colecciones",
  hoverBack: true,
  zoom: true,
};
export function parseCatalogView(raw: unknown): CatalogView {
  const o = bag(raw);
  const d = DEFAULT_CATALOG_VIEW;
  const saved = bag(o["filters"]);
  const filters = { ...d.filters };
  for (const key of FILTER_KEYS) filters[key] = flag(saved[key], d.filters[key]);
  return {
    columnsDesktop: whole(o["columnsDesktop"], d.columnsDesktop, 2, 4) as 2 | 3 | 4,
    columnsMobile: whole(o["columnsMobile"], d.columnsMobile, 1, 2) as 1 | 2,
    filters,
    defaultSort: oneOf(o["defaultSort"], SORT_VALUES, d.defaultSort),
    hoverBack: flag(o["hoverBack"], d.hoverBack),
    zoom: flag(o["zoom"], d.zoom),
  };
}

// ───────── Orders, tracking, WhatsApp and prices ─────────

export interface OrderTexts {
  prefix: string;
  trackingUrl: string;
  trackingLabel: string;
  /** Subject of the new-order email; {pedido} is replaced by the order number. */
  notifySubject: string;
}
export const DEFAULT_ORDER_TEXTS: OrderTexts = {
  prefix: "HVN",
  trackingUrl: "https://zoom.red/tracking-de-envios-personas/",
  trackingLabel: "Rastrear envío ZOOM",
  notifySubject: "Nuevo pedido {pedido} con pago local",
};
export const cleanPrefix = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
export function parseOrderTexts(raw: unknown): OrderTexts {
  const o = bag(raw);
  const d = DEFAULT_ORDER_TEXTS;
  const url = text(o["trackingUrl"], d.trackingUrl, 300);
  return {
    prefix: cleanPrefix(text(o["prefix"], d.prefix, 20)) || d.prefix,
    trackingUrl: isSafeLink(url) ? url : d.trackingUrl,
    trackingLabel: required(o["trackingLabel"], d.trackingLabel, 40),
    notifySubject: required(o["notifySubject"], d.notifySubject, 120).replace(/[\r\n]+/g, " "),
  };
}

export interface WhatsAppTexts {
  floating: boolean;
  floatingLabel: string;
  floatingMessage: string;
  shippingMessage: string;
  /** {pedido} is replaced by the order number. */
  orderMessage: string;
}
export const DEFAULT_WHATSAPP: WhatsAppTexts = {
  floating: true,
  floatingLabel: "WhatsApp",
  floatingMessage: "",
  shippingMessage: "",
  orderMessage: "Hola, quiero consultar mi pedido {pedido}.",
};
export function parseWhatsApp(raw: unknown): WhatsAppTexts {
  const o = bag(raw);
  const d = DEFAULT_WHATSAPP;
  return {
    floating: flag(o["floating"], d.floating),
    floatingLabel: required(o["floatingLabel"], d.floatingLabel, 24),
    floatingMessage: text(o["floatingMessage"], d.floatingMessage, 300),
    shippingMessage: text(o["shippingMessage"], d.shippingMessage, 300),
    orderMessage: required(o["orderMessage"], d.orderMessage, 300),
  };
}
/** Replaces {pedido}, {marca}… in a text the owner wrote. */
export function fillText(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
/** A WhatsApp chat link, with the message already written when there is one. */
export function whatsappLink(number: string, message = ""): string {
  const base = `https://wa.me/${number.replace(/\D/g, "")}`;
  return message.trim() ? `${base}?text=${encodeURIComponent(message.trim())}` : base;
}

export interface PriceStyle {
  format: "intl" | "symbol" | "code";
  decimals: "always" | "auto";
}
export const DEFAULT_PRICE_STYLE: PriceStyle = { format: "intl", decimals: "always" };
export function parsePriceStyle(raw: unknown): PriceStyle {
  const o = bag(raw);
  return {
    format: oneOf(o["format"], ["intl", "symbol", "code"] as const, DEFAULT_PRICE_STYLE.format),
    decimals: oneOf(o["decimals"], ["always", "auto"] as const, DEFAULT_PRICE_STYLE.decimals),
  };
}

// ───────── Workshop ─────────

export const DESIGN_FORMATS = [
  { type: "image/png", label: "PNG" },
  { type: "image/jpeg", label: "JPG" },
  { type: "image/webp", label: "WebP" },
  { type: "application/pdf", label: "PDF" },
] as const;
/** The storage only accepts files up to this size, whatever the owner chooses. */
export const HARD_MAX_DESIGN_MB = 10;
export interface WorkshopRules {
  maxMb: number;
  formats: string[];
  sizeMin: number;
  sizeMax: number;
  /** Closest the design center may get to an edge, in % of the photo. */
  margin: number;
  startX: number;
  startY: number;
  startSize: number;
}
export const DEFAULT_WORKSHOP_RULES: WorkshopRules = {
  maxMb: 10,
  formats: DESIGN_FORMATS.map((f) => f.type),
  sizeMin: 10,
  sizeMax: 55,
  margin: 15,
  startX: 50,
  startY: 45,
  startSize: 25,
};
export function parseWorkshopRules(raw: unknown): WorkshopRules {
  const o = bag(raw);
  const d = DEFAULT_WORKSHOP_RULES;
  const chosen = Array.isArray(o["formats"])
    ? DESIGN_FORMATS.map((f) => f.type as string).filter((type) => (o["formats"] as unknown[]).includes(type))
    : d.formats;
  const sizeMin = whole(o["sizeMin"], d.sizeMin, 5, 60);
  const sizeMax = whole(o["sizeMax"], d.sizeMax, sizeMin + 5, 90);
  const margin = whole(o["margin"], d.margin, 0, 40);
  return {
    maxMb: whole(o["maxMb"], d.maxMb, 1, HARD_MAX_DESIGN_MB),
    formats: chosen.length > 0 ? chosen : d.formats,
    sizeMin,
    sizeMax,
    margin,
    startX: whole(o["startX"], d.startX, margin, 100 - margin),
    startY: whole(o["startY"], d.startY, margin, 100 - margin),
    startSize: whole(o["startSize"], d.startSize, sizeMin, sizeMax),
  };
}
export const formatLabels = (rules: WorkshopRules) =>
  DESIGN_FORMATS.filter((f) => rules.formats.includes(f.type)).map((f) => f.label);

export interface WorkshopPage {
  eyebrow: string;
  title: string;
  intro: string;
  previewNote: string;
}
export const DEFAULT_WORKSHOP_PAGE: WorkshopPage = {
  eyebrow: "Heaven / Crea desde cero",
  title: "Taller de\npersonalización",
  intro:
    "Compra una pieza de la colección o dale tu toque propio. Aquí eliges la prenda, subes tu diseño ya listo y ajustas cómo quieres colocarlo.",
  previewNote:
    "Vista previa orientativa, no una simulación exacta del estampado. Las proporciones y colores finales dependen del archivo y la prenda. Un PDF se adjunta como original, sin vista previa sobre la prenda.",
};
export function parseWorkshopPage(raw: unknown): WorkshopPage {
  const o = bag(raw);
  const d = DEFAULT_WORKSHOP_PAGE;
  return {
    eyebrow: text(o["eyebrow"], d.eyebrow, 80),
    title: required(o["title"], d.title, 80),
    intro: text(o["intro"], d.intro, 500),
    previewNote: text(o["previewNote"], d.previewNote, 500),
  };
}

// ───────── How each page looks when shared ─────────

export const SEO_KEYS = ["home", "catalog", "workshop", "how", "shipping", "about"] as const;
export type SeoKey = (typeof SEO_KEYS)[number];
export interface PageSeo {
  title: string;
  description: string;
}
export type SiteSeo = Record<SeoKey, PageSeo>;
export const DEFAULT_SEO: SiteSeo = {
  home: { title: "", description: "" },
  catalog: { title: "", description: "" },
  workshop: { title: "", description: "" },
  how: { title: "", description: "" },
  shipping: { title: "", description: "" },
  about: { title: "", description: "" },
};
export function parseSeo(raw: unknown): SiteSeo {
  const o = bag(raw);
  const page = (key: SeoKey): PageSeo => ({
    title: text(bag(o[key])["title"], "", 70),
    description: text(bag(o[key])["description"], "", 170),
  });
  return { home: page("home"), catalog: page("catalog"), workshop: page("workshop"), how: page("how"), shipping: page("shipping"), about: page("about") };
}
/** Page title and description for search engines and share cards: the owner's, or the usual ones. */
export function pageMeta(saved: PageSeo | undefined, title: string, description: string, card: "summary" | "summary_large_image" = "summary") {
  const t = saved?.title || title;
  const d = saved?.description || description;
  return [
    { title: t },
    { name: "description", content: d },
    { property: "og:title", content: t },
    { property: "og:description", content: d },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: card },
  ];
}
