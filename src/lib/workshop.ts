import { z } from "zod";
export const DESIGN_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
export const MAX_DESIGN_BYTES = 10 * 1024 * 1024;
export const placementSchema = z.object({
  variantId: z.string().uuid(),
  side: z.enum(["front", "back"]),
  x: z.number().min(15).max(85),
  y: z.number().min(15).max(85),
  width: z.number().min(10).max(55),
  notes: z.string().trim().max(500),
});
export function validateDesign(value: unknown): File {
  if (!(value instanceof File) || value.size === 0) throw new Error("Sube tu diseño ya listo.");
  if (value.size > MAX_DESIGN_BYTES) throw new Error("El diseño supera los 10 MB.");
  if (!DESIGN_TYPES.includes(value.type)) throw new Error("Usa PNG, JPG, WebP o PDF.");
  return value;
}
export function personalizedPrice(base: number, surcharge: number | null | undefined): number {
  if (surcharge == null || !Number.isFinite(surcharge) || surcharge < 0)
    throw new Error("La personalización aún no tiene precio definido.");
  return (Math.round(base * 100) + Math.round(surcharge * 100)) / 100;
}
export type DesignDetails = {
  id: string;
  file_name: string;
  side: string;
  notes: string;
  x: number;
  y: number;
  width: number;
};

export type SideDraft = { file: File | null; x: number; y: number; width: number; notes: string };
export type WorkshopDrafts = Record<"front" | "back", SideDraft>;
export function emptyWorkshopDrafts(): WorkshopDrafts {
  return {
    front: { file: null, x: 50, y: 45, width: 25, notes: "" },
    back: { file: null, x: 50, y: 45, width: 25, notes: "" },
  };
}
export function updateWorkshopSide(
  drafts: WorkshopDrafts,
  side: "front" | "back",
  patch: Partial<SideDraft>,
): WorkshopDrafts {
  return { ...drafts, [side]: { ...drafts[side], ...patch } };
}
