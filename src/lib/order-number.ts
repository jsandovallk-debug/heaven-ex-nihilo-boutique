/** The database assigns the sequence; UUIDs are never customer-facing numbers. */
export function formatOrderNumber(number: number | null | undefined): string {
  return typeof number === "number" && Number.isSafeInteger(number) && number > 0
    ? `HVN-${String(number).padStart(4, "0")}`
    : "Por asignar";
}