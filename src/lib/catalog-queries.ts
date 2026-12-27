import { queryOptions } from "@tanstack/react-query";
import { getProductByHandle, getProducts, getStoreSettings } from "./catalog.functions";

export const productsQueryOptions = queryOptions({
  queryKey: ["catalog", "products"],
  queryFn: () => getProducts(),
  staleTime: 30_000,
});

export const productQueryOptions = (handle: string) =>
  queryOptions({
    queryKey: ["catalog", "product", handle],
    queryFn: () => getProductByHandle({ data: { handle } }),
    staleTime: 30_000,
  });

export const settingsQueryOptions = queryOptions({
  queryKey: ["catalog", "settings"],
  queryFn: () => getStoreSettings(),
  staleTime: 60_000,
});
