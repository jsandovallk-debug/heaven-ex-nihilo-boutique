import { useSuspenseQuery } from "@tanstack/react-query";
import { settingsQueryOptions } from "@/lib/catalog-queries";

/** Store settings (brand, texts, payment data); loaded once by the root route. */
export function useSettings() {
  return useSuspenseQuery(settingsQueryOptions).data;
}
