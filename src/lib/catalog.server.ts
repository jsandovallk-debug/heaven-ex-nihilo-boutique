import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  mapProduct,
  mapSettings,
  PRODUCT_SELECT,
  type Collection,
  type Product,
  type StoreSettings,
} from "./catalog";
import { parseSiteContent, savedLogoPaths } from "./site-content";

/** Server client for public reads: runs as a visitor, so only published data is visible. */
export function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await publicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("workshop_only", false)
    .order("position")
    .order("created_at")
    .limit(500);
  if (error) throw new Error(`No se pudo leer el catálogo: ${error.message}`);
  return data.map(mapProduct);
}

/** Visitors only receive the collections the owner left visible. */
export async function fetchCollections(): Promise<Collection[]> {
  const { data, error } = await publicClient()
    .from("collections")
    .select("id, handle, name, description")
    .order("position")
    .order("created_at")
    .limit(200);
  if (error) {
    console.error("Collections read failed:", error.message);
    return [];
  }
  return data;
}

export async function fetchProductByHandle(handle: string): Promise<Product | null> {
  const { data, error } = await publicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("handle", handle)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer la prenda: ${error.message}`);
  return data ? mapProduct(data) : null;
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const { data, error } = await publicClient().from("store_settings").select("*").maybeSingle();
  if (error) console.error("Store settings read failed:", error.message);
  return mapSettings(data);
}

export async function fetchWorkshopProducts(): Promise<Product[]> {
  const { data, error } = await publicClient()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("customization_enabled", true)
    .order("position")
    .order("id")
    .limit(500);
  if (error) throw new Error("No pudimos cargar las prendas del taller.");
  return data.map(mapProduct);
}

/** True when a stored file is the photo of a visible garment or the current store logo. */
export async function isPublicImage(path: string): Promise<boolean> {
  const client = publicClient();
  // Visitors can only read photo rows of published garments.
  const photo = await client.from("product_images").select("id").eq("path", path).limit(1);
  if (photo.data?.length) return true;
  const settings = await client.from("store_settings").select("site_content").maybeSingle();
  return savedLogoPaths(parseSiteContent(settings.data?.site_content)).includes(path);
}
