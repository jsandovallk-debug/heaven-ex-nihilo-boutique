import { z } from "zod";
import { DEFAULT_WORKSHOP_RULES, formatLabels, type WorkshopRules } from "./site-extras";
export const DESIGN_TYPES = DEFAULT_WORKSHOP_RULES.formats;
export const MAX_DESIGN_BYTES = 10 * 1024 * 1024;
/** Where a design may sit, within the limits saved in Ajustes. */
export const placementSchemaFor = (rules: WorkshopRules) =>
  z.object({
    variantId: z.string().uuid(),
    side: z.enum(["front", "back"]),
    x: z.number().min(rules.margin).max(100 - rules.margin),
    y: z.number().min(rules.margin).max(100 - rules.margin),
    width: z.number().min(rules.sizeMin).max(rules.sizeMax),
    notes: z.string().trim().max(500),
  });
export const placementSchema = placementSchemaFor(DEFAULT_WORKSHOP_RULES);
/** "PNG, JPG o PDF": the formats the owner accepts, as a sentence. */
export function formatList(rules: WorkshopRules): string {
  const labels = formatLabels(rules);
  return labels.length > 1 ? `${labels.slice(0, -1).join(", ")} o ${labels[labels.length - 1]}` : (labels[0] ?? "");
}
export function validateDesign(value: unknown, rules: WorkshopRules = DEFAULT_WORKSHOP_RULES): File {
  if (!(value instanceof File) || value.size === 0) throw new Error("Sube tu diseño ya listo.");
  if (value.size > rules.maxMb * 1024 * 1024) throw new Error(`El diseño supera los ${rules.maxMb} MB.`);
  if (!rules.formats.includes(value.type)) throw new Error(`Usa ${formatList(rules)}.`);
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
export function emptyWorkshopDrafts(rules: WorkshopRules = DEFAULT_WORKSHOP_RULES): WorkshopDrafts {
  const start = { x: rules.startX, y: rules.startY, width: rules.startSize };
  return {
    front: { file: null, ...start, notes: "" },
    back: { file: null, ...start, notes: "" },
  };
}
export function updateWorkshopSide(
  drafts: WorkshopDrafts,
  side: "front" | "back",
  patch: Partial<SideDraft>,
): WorkshopDrafts {
  return { ...drafts, [side]: { ...drafts[side], ...patch } };
}
