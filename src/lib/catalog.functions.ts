import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  fetchCollections,
  fetchProductByHandle,
  fetchProducts,
  fetchStoreSettings,
  fetchWorkshopProducts,
} from "./catalog.server";

export const getProducts = createServerFn({ method: "GET" }).handler(async () => fetchProducts());

export const getProductByHandle = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ handle: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => fetchProductByHandle(data.handle));

export const getStoreSettings = createServerFn({ method: "GET" }).handler(async () =>
  fetchStoreSettings(),
);

export const getWorkshopProducts = createServerFn({ method: "GET" }).handler(async () =>
  fetchWorkshopProducts(),
);

export const getCollections = createServerFn({ method: "GET" }).handler(async () => fetchCollections());
