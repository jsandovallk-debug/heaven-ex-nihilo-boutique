import { describe, expect, it } from "vitest";
import { mapSettings } from "@/lib/catalog";
import {
  DEFAULT_SITE_CONTENT,
  MAX_LEGAL_BODY,
  footerCopyright,
  parseSiteContent,
  pickFeatured,
  pickHeroLogo,
  savedLogoPaths,
} from "@/lib/site-content";

describe("page content edited in Ajustes", () => {
  it("keeps legal titles, content, visibility and date saved by the owner", () => {
    const site = parseSiteContent({ legal: { terms: { enabled: false, label: "Condiciones", title: "Compras", effectiveDate: "2026-12-27", body: "Primera línea\nSegunda línea" } } });
    expect(site.legal.terms).toEqual({ enabled: false, label: "Condiciones", title: "Compras", effectiveDate: "2026-12-27", body: "Primera línea\nSegunda línea" });
    expect(site.legal.privacy).toEqual(DEFAULT_SITE_CONTENT.legal.privacy);
  });

  it("allows an empty legal document and rejects invalid dates and oversized content", () => {
    expect(parseSiteContent({ legal: { terms: { body: " " } } }).legal.terms.body).toBe("");
    for (const effectiveDate of ["2026-02-30", "not a date", "2026-13-01"]) {
      expect(parseSiteContent({ legal: { terms: { effectiveDate } } }).legal.terms.effectiveDate).toBe("");
    }
    expect(parseSiteContent({ legal: { notice: { body: "a".repeat(MAX_LEGAL_BODY + 10) } } }).legal.notice.body).toHaveLength(MAX_LEGAL_BODY);
  });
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

  it("changes the collection logo without changing the brand logo", () => {
    const brand = { path: "brand/main.png", width: 526, height: 166 };
    const collection = { path: "brand/collection.webp", width: 600, height: 200 };
    const site = parseSiteContent({ appearance: { logo: brand }, hero: { logo: collection } });
    expect(pickHeroLogo(site)).toEqual(collection);
    expect(site.appearance.logo).toEqual(brand);
    expect(savedLogoPaths(site)).toEqual([brand.path, collection.path]);
  });

  it("returns to the main logo when the collection logo is removed", () => {
    const brand = { path: "brand/main.png", width: 526, height: 166 };
    const site = parseSiteContent({ appearance: { logo: brand }, hero: { logo: null } });
    expect(pickHeroLogo(site)).toEqual(brand);
    expect(savedLogoPaths(site)).toEqual([brand.path]);
    expect(pickHeroLogo(parseSiteContent({}))).toBeNull();
  });

  it("saves cover visibility without hiding the brand logo", () => {
    const brand = { path: "brand/main.png", width: 526, height: 166 };
    const site = parseSiteContent({ appearance: { logo: brand }, hero: { logoEnabled: false } });
    expect(site.hero.logoEnabled).toBe(false);
    expect(site.appearance.logo).toEqual(brand);
    expect(parseSiteContent({}).hero.logoEnabled).toBe(true);
  });

  it("keeps the chosen cover size and falls back to the existing size", () => {
    expect(parseSiteContent({ hero: { logoSize: "small" } }).hero.logoSize).toBe("small");
    expect(parseSiteContent({ hero: { logoSize: "large" } }).hero.logoSize).toBe("large");
    expect(parseSiteContent({ hero: { logoSize: "invalid" } }).hero.logoSize).toBe("medium");
  });

  it("never makes an unrelated file public as a collection logo", () => {
    const site = parseSiteContent({ hero: { logo: { path: "private/design.png", width: 400, height: 120 } } });
    expect(site.hero.logo).toBeNull();
    expect(savedLogoPaths(site)).toEqual([]);
  });

  it("retains a file still referenced by either logo", () => {
    const brand = { path: "brand/shared.png", width: 526, height: 166 };
    const before = parseSiteContent({ appearance: { logo: brand }, hero: { logo: brand } });
    const after = parseSiteContent({ hero: { logo: brand } });
    expect(savedLogoPaths(before).filter((path) => !savedLogoPaths(after).includes(path))).toEqual([]);
  });

  it("shows the copyright with the current year, or the owner's own text", () => {
    expect(footerCopyright(parseSiteContent({}), "Heaven Ex Nihilo", 2026)).toBe(
      "© 2026 Heaven Ex Nihilo. Todos los derechos reservados.",
    );
    expect(
      footerCopyright(
        parseSiteContent({ footer: { copyright: "  Hecho en Caracas.  " } }),
        "Heaven Ex Nihilo",
        2026,
      ),
    ).toBe("Hecho en Caracas.");
  });
});
