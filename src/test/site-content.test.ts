import { describe, expect, it } from "vitest";
import { mapSettings } from "@/lib/catalog";
import { DEFAULT_SITE_CONTENT, parseSiteContent, pickFeatured } from "@/lib/site-content";

describe("page content edited in Ajustes", () => {
  it("keeps the current page texts until the owner changes them", () => {
    expect(parseSiteContent({})).toEqual(DEFAULT_SITE_CONTENT);
    expect(mapSettings(null).site.hero.headline).toBe("Tu estilo.\nDesde cero.");
  });

  it("shows what the owner saved and keeps the rest", () => {
    const site = parseSiteContent({
      hero: { headline: "Nueva temporada", primaryLabel: "Comprar" },
      announcement: { enabled: false, messages: ["Envíos por ZOOM", "  ", 4] },
      howToOrder: { enabled: false, steps: [{ title: "Paso único", text: "Escríbenos" }, { text: "sin título" }] },
      appearance: { corners: "square", barStyle: "light" },
    });
    expect(site.hero.headline).toBe("Nueva temporada");
    expect(site.hero.primaryLabel).toBe("Comprar");
    expect(site.hero.secondaryLabel).toBe("Personalizar prenda");
    expect(site.announcement).toEqual({ enabled: false, messages: ["Envíos por ZOOM"] });
    expect(site.howToOrder.enabled).toBe(false);
    expect(site.howToOrder.steps).toEqual([{ title: "Paso único", text: "Escríbenos" }]);
    expect(site.appearance.corners).toBe("square");
    expect(site.appearance.barStyle).toBe("light");
    expect(site.shipping.enabled).toBe(true);
  });

  it("never leaves the cover without a headline or button texts", () => {
    const site = parseSiteContent({ hero: { headline: "   ", primaryLabel: "" } });
    expect(site.hero.headline).toBe(DEFAULT_SITE_CONTENT.hero.headline);
    expect(site.hero.primaryLabel).toBe(DEFAULT_SITE_CONTENT.hero.primaryLabel);
  });

  it("only publishes https social links", () => {
    const site = parseSiteContent({
      footer: {
        instagram: "https://www.instagram.com/heaven",
        tiktok: "javascript:alert(1)",
        facebook: "facebook.com/heaven",
      },
    });
    expect(site.footer.instagram).toBe("https://www.instagram.com/heaven");
    expect(site.footer.tiktok).toBe("");
    expect(site.footer.facebook).toBe("");
  });

  it("only accepts a logo stored in the brand folder", () => {
    const ok = { path: "brand/logo-1.png", width: 400, height: 120 };
    expect(parseSiteContent({ appearance: { logo: ok } }).appearance.logo).toEqual(ok);
    const outside = { path: "../payment-proofs/x.png", width: 400, height: 120 };
    expect(parseSiteContent({ appearance: { logo: outside } }).appearance.logo).toBeNull();
  });

  it("features the chosen garment, or the first one when it is gone", () => {
    const products = [{ id: "a" }, { id: "b" }];
    expect(pickFeatured(products, "b")?.id).toBe("b");
    expect(pickFeatured(products, "missing")?.id).toBe("a");
    expect(pickFeatured(products, null)?.id).toBe("a");
  });
});
