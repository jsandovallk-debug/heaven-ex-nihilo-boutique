import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_CONTENT, parseSiteContent, visibleNavItems } from "@/lib/site-content";

describe("editable brand page", () => {
  it("keeps the saved brand presentation, values and button when settings are saved again", () => {
    const site = parseSiteContent({ about: { title: "Sobre Heaven", body: "Nuestra historia\n\nNuestro presente", pillars: [{ title: "Crear", text: "Desde cero" }], buttonTarget: "whatsapp", buttonLabel: "Hablemos" } });
    expect(parseSiteContent(site).about).toEqual(site.about);
    expect(site.about).toMatchObject({ title: "Sobre Heaven", body: "Nuestra historia\n\nNuestro presente", pillars: [{ title: "Crear", text: "Desde cero" }], buttonTarget: "whatsapp", buttonLabel: "Hablemos" });
    expect(site.hero).toEqual(DEFAULT_SITE_CONTENT.hero);
  });
  it("hides About in both menus when the page is disabled, without changing other links", () => {
    const site = parseSiteContent({ about: { enabled: false } });
    expect(visibleNavItems(site).map((item) => item.key)).toEqual(["home", "catalog", "workshop", "how", "shipping"]);
    expect(visibleNavItems(DEFAULT_SITE_CONTENT).some((item) => item.key === "about")).toBe(true);
  });
  it("can hide only the link while leaving the page enabled", () => {
    const site = parseSiteContent({ nav: { items: [{ key: "about", label: "La marca", visible: false }] } });
    expect(site.about.enabled).toBe(true);
    expect(visibleNavItems(site).some((item) => item.key === "about")).toBe(false);
  });
  it("allows no pillars or button and safely bounds malformed values", () => {
    expect(parseSiteContent({ about: { pillars: [], buttonLabel: "" } }).about).toMatchObject({ pillars: [], buttonLabel: "" });
    const about = parseSiteContent({ about: { title: null, body: "x".repeat(6010), pillars: Array.from({ length: 8 }, () => ({ title: "Valor", text: "a" })), buttonTarget: "javascript:alert(1)" } }).about;
    expect(about.body).toHaveLength(6000);
    expect(about.pillars).toHaveLength(6);
    expect(about.title).toBe("Quiénes somos");
    expect(about.buttonTarget).toBe("catalog");
  });
});