import { DEFAULT_ORDER_TEXTS } from "./site-extras";

/** The database assigns the sequence; UUIDs are never customer-facing numbers. The prefix is the one saved in Ajustes. */
export function formatOrderNumber(number: number | null | undefined, prefix: string = DEFAULT_ORDER_TEXTS.prefix): string {
  return typeof number === "number" && Number.isSafeInteger(number) && number > 0
    ? `${prefix}-${String(number).padStart(4, "0")}`
    : "Por asignar";
}
