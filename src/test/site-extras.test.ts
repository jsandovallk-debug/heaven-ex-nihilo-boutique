import { describe, expect, it } from "vitest";
import { formatPrice } from "@/lib/format";
import { formatOrderNumber } from "@/lib/order-number";
import { DEFAULT_SITE_CONTENT, parseSiteContent, siteProblem } from "@/lib/site-content";
import { fillText, fontsHref, pageMeta, themeCss, themeProblem, whatsappLink } from "@/lib/site-extras";
import { emptyWorkshopDrafts, placementSchemaFor, validateDesign } from "@/lib/workshop";

describe("look chosen in Ajustes", () => {
  it("changes nothing until the owner chooses colors, fonts or sizes", () => {
    expect(themeCss(DEFAULT_SITE_CONTENT.theme)).toBe("");
    expect(fontsHref(DEFAULT_SITE_CONTENT.theme)).toBe("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap");
  });

  it("applies saved colors, the dark style and the chosen fonts", () => {
    const { theme } = parseSiteContent({ theme: { mode: "dark", button: "#ff3b30", fontHeading: "oswald", headingSize: "large", barSpeed: "fast" } });
    expect(theme).toMatchObject({ mode: "dark", button: "#ff3b30", fontHeading: "oswald" });
    const css = themeCss(theme);
    expect(css).toContain("color-scheme:dark");
    expect(css).toContain('"Oswald"');
    expect(css).toContain("zoom:1.1");
    expect(css).toContain("animation-duration:18s");
    expect(fontsHref(theme)).toContain("family=Oswald");
  });

  it("never keeps colors that would make the store unreadable", () => {
    const unreadable = parseSiteContent({ theme: { background: "#ffffff", text: "#fafafa", button: "#fefefe" } }).theme;
    expect(unreadable).toMatchObject({ background: "", text: "", button: "" });
    expect(themeProblem({ ...DEFAULT_SITE_CONTENT.theme, background: "#ffffff", text: "#eeeeee" })).toMatch(/texto/);
    expect(themeProblem({ ...DEFAULT_SITE_CONTENT.theme, button: "#ffffff" })).toMatch(/botones/);
    expect(themeProblem({ ...DEFAULT_SITE_CONTENT.theme, mode: "dark" })).toBeNull();
    expect(parseSiteContent({ theme: { background: "red; } body { display:none", fontBody: "comic" } }).theme).toMatchObject({ background: "", fontBody: "space-grotesk" });
  });
});

describe("menu and footer links", () => {
  it("keeps every page once, in the owner's order, with the owner's names", () => {
    const { nav } = parseSiteContent({ nav: { showAdmin: false, items: [{ key: "shipping", label: "Entregas" }, { key: "home", visible: false }, { key: "shipping", label: "Otra" }, { key: "nope" }] } });
    expect(nav.items.map((i) => i.key)).toEqual(["shipping", "home", "catalog", "workshop", "how", "about"]);
    expect(nav.items[0]).toEqual({ key: "shipping", label: "Entregas", visible: true });
    expect(nav.items[1]).toEqual({ key: "home", label: "Inicio", visible: false });
    expect(nav.showAdmin).toBe(false);
  });

  it("only keeps extra networks with a name and an https link", () => {
    const { footer } = parseSiteContent({ footer: { links: [{ label: "YouTube", href: "https://youtube.com/@heaven" }, { label: "Malo", href: "javascript:alert(1)" }, { label: "", href: "https://x.com" }] } });
    expect(footer.links).toEqual([{ label: "YouTube", href: "https://youtube.com/@heaven" }]);
    expect(siteProblem({ ...DEFAULT_SITE_CONTENT, footer: { ...DEFAULT_SITE_CONTENT.footer, links: [{ label: "X", href: "x.com" }] } })).toMatch(/https/);
  });
});

describe("catalog view", () => {
  it("keeps the saved columns, filters and usual order, within what the page supports", () => {
    const { catalogView } = parseSiteContent({ catalogView: { columnsDesktop: 9, columnsMobile: 1, defaultSort: "recientes", hoverBack: false, zoom: false, filters: { price: false, color: "no" } } });
    expect(catalogView).toMatchObject({ columnsDesktop: 4, columnsMobile: 1, defaultSort: "recientes", hoverBack: false, zoom: false });
    expect(catalogView.filters.price).toBe(false);
    expect(catalogView.filters.color).toBe(true);
    expect(parseSiteContent({ catalogView: { defaultSort: "raro" } }).catalogView.defaultSort).toBe("colecciones");
  });
});

describe("orders, tracking and prices", () => {
  it("numbers orders with the saved prefix", () => {
    const { orders } = parseSiteContent({ orders: { prefix: "hex-nihilo!" } });
    expect(orders.prefix).toBe("HEXNIH");
    expect(formatOrderNumber(7, orders.prefix)).toBe("HEXNIH-0007");
    expect(parseSiteContent({ orders: { prefix: "--" } }).orders.prefix).toBe("HVN");
  });

  it("only accepts an https tracking link and keeps the ZOOM one otherwise", () => {
    expect(parseSiteContent({ orders: { trackingUrl: "http://zoom.red" } }).orders.trackingUrl).toBe("https://zoom.red/tracking-de-envios-personas/");
    expect(parseSiteContent({ orders: { trackingUrl: "https://ejemplo.com/rastreo", trackingLabel: "Rastrear" } }).orders).toMatchObject({ trackingUrl: "https://ejemplo.com/rastreo", trackingLabel: "Rastrear" });
    expect(siteProblem({ ...DEFAULT_SITE_CONTENT, orders: { ...DEFAULT_SITE_CONTENT.orders, trackingUrl: "zoom.red" } })).toMatch(/rastreo/);
  });

  it("writes the order number into the WhatsApp message", () => {
    expect(fillText("Hola, pedido {pedido} {otro}", { pedido: "HVN-0003" })).toBe("Hola, pedido HVN-0003 {otro}");
    expect(whatsappLink("+58 412-9444836", " Hola ")).toBe("https://wa.me/584129444836?text=Hola");
    expect(whatsappLink("+58 412-9444836")).toBe("https://wa.me/584129444836");
  });

  it("writes prices in the chosen way", () => {
    expect(formatPrice(25, "USD", { format: "symbol", decimals: "always" })).toBe("$25,00");
    expect(formatPrice(25, "USD", { format: "symbol", decimals: "auto" })).toBe("$25");
    expect(formatPrice(19.5, "USD", { format: "code", decimals: "auto" })).toBe("USD 19,50");
    expect(parseSiteContent({ price: { format: "raro" } }).price).toEqual({ format: "intl", decimals: "always" });
  });
});

describe("workshop limits", () => {
  const rules = parseSiteContent({ workshopRules: { maxMb: 2, formats: ["image/png", "image/svg+xml"], sizeMin: 20, sizeMax: 40, margin: 30, startX: 5, startSize: 80 } }).workshopRules;

  it("keeps the saved limits and pulls the starting position inside them", () => {
    expect(rules).toMatchObject({ maxMb: 2, formats: ["image/png"], sizeMin: 20, sizeMax: 40, margin: 30, startX: 30, startY: 45, startSize: 40 });
    expect(emptyWorkshopDrafts(rules).front).toMatchObject({ x: 30, y: 45, width: 40 });
    expect(parseSiteContent({ workshopRules: { maxMb: 500, formats: [] } }).workshopRules).toMatchObject({ maxMb: 10, formats: DEFAULT_SITE_CONTENT.workshopRules.formats });
  });

  it("rejects files and placements outside the owner's limits", () => {
    expect(() => validateDesign(new File(["a"], "a.jpg", { type: "image/jpeg" }), rules)).toThrow("Usa PNG.");
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "a.png", { type: "image/png" });
    expect(() => validateDesign(big, rules)).toThrow("2 MB");
    expect(validateDesign(new File(["a"], "a.png", { type: "image/png" }), rules).name).toBe("a.png");
    const place = { variantId: "00000000-0000-4000-8000-000000000001", side: "front", x: 50, y: 50, width: 30, notes: "" };
    expect(placementSchemaFor(rules).safeParse(place).success).toBe(true);
    expect(placementSchemaFor(rules).safeParse({ ...place, width: 45 }).success).toBe(false);
    expect(placementSchemaFor(rules).safeParse({ ...place, x: 20 }).success).toBe(false);
  });
});

describe("share texts", () => {
  it("uses the owner's title and description, or the automatic ones", () => {
    const { seo } = parseSiteContent({ seo: { catalog: { title: "Ropa urbana", description: "" } } });
    expect(pageMeta(seo.catalog, "Catálogo — Heaven", "Explora")).toEqual(expect.arrayContaining([{ title: "Ropa urbana" }, { name: "description", content: "Explora" }, { property: "og:title", content: "Ropa urbana" }]));
    expect(pageMeta(seo.home, "Inicio", "Hola")[0]).toEqual({ title: "Inicio" });
  });
});
