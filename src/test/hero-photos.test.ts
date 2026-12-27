import { describe, expect, it } from "vitest";
import { parseSiteContent, pickHeroPhotos } from "@/lib/site-content";
import type { Product } from "@/lib/catalog";
const id = "11111111-1111-4111-8111-111111111111";
const product: Product = { id, title: "Camisa", handle: "camisa", description: "", category: "", price: 10, isPublished: true, variants: [], images: [{ path: "front.jpg", alt: "Frente" }, { path: "back.jpg", alt: "Espalda" }] };
const refs = [{ productId: id, path: "back.jpg" }, { productId: id, path: "front.jpg" }];
describe("exact cover photos", () => {
  it("shows both faces of the same garment in the selected order", () => {
    const hero = parseSiteContent({ hero: { photos: refs } }).hero;
    expect(pickHeroPhotos([product], hero).map((s) => s.image.alt)).toEqual(["Espalda", "Frente"]);
  });
  it("allows ten distinct photos, rejects duplicates and malformed references", () => {
    const photos = Array.from({ length: 12 }, (_, i) => ({ productId: id, path: `${i}.jpg` }));
    expect(parseSiteContent({ hero: { photos: [null, { productId: "bad", path: "x" }, photos[0], ...photos] } }).hero.photos).toEqual(photos.slice(0, 10));
  });
  it("skips missing and unrelated photos, without serving arbitrary saved paths", () => {
    const hero = parseSiteContent({ hero: { photos: [{ productId: id, path: "private.jpg" }, refs[0]] } }).hero;
    expect(pickHeroPhotos([product], hero).map((s) => s.image.path)).toEqual(["back.jpg"]);
  });
  it("uses the first available photo when none is selected, even if the first garment has none", () => {
    const hero = parseSiteContent({ hero: { photos: [] } }).hero;
    expect(pickHeroPhotos([{ ...product, id: "empty", images: [] }, product], hero).map((s) => s.image.path)).toEqual(["front.jpg"]);
    expect(pickHeroPhotos([], hero)).toEqual([]);
  });
  it("keeps old cover selections until the owner changes them", () => {
    const hero = parseSiteContent({ hero: { slides: [id] } }).hero;
    expect(hero.photos).toBeNull();
    expect(pickHeroPhotos([product], hero).map((s) => s.image.path)).toEqual(["front.jpg"]);
  });
});
