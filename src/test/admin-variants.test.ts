import { describe, expect, it } from "vitest";
import { addDraftColor, addDraftSize, draftSizes, setDraftStock, type VariantDraft } from "@/lib/admin-variants";

const variants: VariantDraft[] = [
  { key: "black-m", id: "black-m", color: "Negro", colorHex: "#000000", size: "M", stock: "4" },
  { key: "black-l", id: "black-l", color: "Negro", colorHex: "#000000", size: "L", stock: "2" },
  { key: "white-m", id: "white-m", color: "Blanco", colorHex: "#ffffff", size: "M", stock: "3" },
];
describe("grouped garment editor", () => {
  it("defines each size once, preserving existing variants and their stock", () => {
    expect(draftSizes(variants)).toEqual(["M", "L"]);
    expect(addDraftSize(variants, " m ", () => "new")).toBe(variants);
    expect(addDraftSize(variants, "XL", () => "new")).toEqual([
      ...variants,
      { key: "new", id: null, color: "Negro", colorHex: "#000000", size: "XL", stock: "0" },
      { key: "new", id: null, color: "Blanco", colorHex: "#ffffff", size: "XL", stock: "0" },
    ]);
  });
  it("starts every size of a new color at zero instead of copying another color's stock", () => {
    expect(addDraftColor(variants, "Azul", () => "new")).toEqual([
      ...variants,
      { key: "new", id: null, color: "Azul", colorHex: "", size: "M", stock: "0" },
      { key: "new", id: null, color: "Azul", colorHex: "", size: "L", stock: "0" },
    ]);
    expect(addDraftColor(variants, " negro ", () => "new")).toBe(variants);
  });
  it("changes only the chosen color and size while retaining its saved identity", () => {
    expect(setDraftStock(variants, "Negro", "M", "7", () => "new")).toEqual([
      { ...variants[0]!, stock: "7" }, ...variants.slice(1),
    ]);
  });
  it("creates a missing size for that color without disturbing other combinations", () => {
    expect(setDraftStock(variants, "Blanco", "L", "5", () => "new")).toEqual([
      ...variants, { key: "new", id: null, color: "Blanco", colorHex: "#ffffff", size: "L", stock: "5" },
    ]);
  });
  it("keeps garments without colors editable", () => {
    expect(addDraftSize([], "Única", () => "new")).toEqual([
      { key: "new", id: null, color: "", colorHex: "", size: "Única", stock: "0" },
    ]);
  });
});