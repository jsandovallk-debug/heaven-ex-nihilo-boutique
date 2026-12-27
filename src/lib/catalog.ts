import { BRAND_NAME, BRAND_TAGLINE } from "./brand";
import { parsePaymentMethods, type PaymentMethod } from "./payment-methods";
import { parseSiteContent, type SiteContent } from "./site-content";

export interface ProductVariant {
  id: string;
  size: string;
  color?: string;
  colorHex?: string;
  stock: number;
}

export interface ProductImage {
  path: string;
  alt: string;
  color?: string;
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  description: string;
  category: string;
  price: number;
  isPublished: boolean;
  customizationEnabled?: boolean;
  customizationPrice?: number | null;
  customizationBothPrice?: number | null;
  workshopOnly?: boolean;
  collectionId?: string | null;
  createdAt?: string;
  variants: ProductVariant[];
  images: ProductImage[];
}

/** A group of garments the owner manages in Administración → Colecciones. */
export interface Collection {
  id: string;
  handle: string;
  name: string;
  description: string;
}

export interface StoreSettings {
  brandName: string;
  brandTagline: string;
  homeEyebrow: string;
  homeQuote: string;
  bsRate: number | null;
  bcvRate: number | null;
  bcvValueDate: string | null;
  bcvCheckedAt: string | null;
  bcvError: string | null;
  paymentMethods: PaymentMethod[];
  whatsappNumber: string;
  shippingCarrier: string;
  shippingDetails: string;
  site: SiteContent;
}

export const PRODUCT_SELECT =
  "id, handle, title, description, category, price, is_published, customization_enabled, customization_price, customization_both_price, workshop_only, collection_id, position, created_at, product_variants(id, size, color, color_hex, stock, position), product_images(id, path, alt, color, position)";

export interface ProductRow {
  id: string;
  handle: string;
  title: string;
  description: string;
  category: string;
  price: number;
  is_published: boolean;
  customization_enabled?: boolean;
  customization_price?: number | null;
  customization_both_price?: number | null;
  workshop_only?: boolean;
  collection_id?: string | null;
  created_at?: string;
  product_variants: Array<{ id: string; size: string; color?: string; color_hex?: string; stock: number; position: number }>;
  product_images: Array<{ id: string; path: string; alt: string; color?: string; position: number }>;
}

export function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    handle: row.handle,
    title: row.title,
    description: row.description,
    category: row.category,
    price: Number(row.price),
    isPublished: row.is_published,
    customizationEnabled: row.customization_enabled ?? false,
    customizationPrice: row.customization_price == null ? null : Number(row.customization_price),
    customizationBothPrice:
      row.customization_both_price == null ? null : Number(row.customization_both_price),
    workshopOnly: row.workshop_only ?? false,
    collectionId: row.collection_id ?? null,
    createdAt: row.created_at ?? "",
    variants: [...row.product_variants]
      .sort((a, b) => a.position - b.position)
      .map((v) => ({ id: v.id, size: v.size, color: v.color ?? "", colorHex: v.color_hex ?? "", stock: v.stock })),
    images: [...row.product_images]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ path: i.path, alt: i.alt, color: i.color ?? "" })),
  };
}

export interface SettingsRow {
  brand_name: string;
  brand_tagline: string;
  home_eyebrow: string;
  home_quote: string;
  bs_rate: number | null;
  bcv_rate?: number | null;
  bcv_value_date?: string | null;
  bcv_checked_at?: string | null;
  bcv_error?: string | null;
  payment_methods: unknown;
  whatsapp_number?: string;
  shipping_carrier?: string;
  shipping_details?: string;
  site_content?: unknown;
}

export function mapSettings(row: SettingsRow | null): StoreSettings {
  return {
    brandName: row?.brand_name || BRAND_NAME,
    brandTagline: row?.brand_tagline ?? BRAND_TAGLINE,
    homeEyebrow: row?.home_eyebrow ?? "",
    homeQuote: row?.home_quote ?? "",
    bsRate: row?.bs_rate != null ? Number(row.bs_rate) : null,
    bcvRate: row?.bcv_rate != null ? Number(row.bcv_rate) : null,
    bcvValueDate: row?.bcv_value_date ?? null,
    bcvCheckedAt: row?.bcv_checked_at ?? null,
    bcvError: row?.bcv_error ?? null,
    paymentMethods: parsePaymentMethods(row?.payment_methods ?? []),
    whatsappNumber: row?.whatsapp_number ?? "",
    shippingCarrier: row?.shipping_carrier ?? "",
    shippingDetails: row?.shipping_details ?? "",
    site: parseSiteContent(row?.site_content),
  };
}

/** Product photos live in a private bucket and are served through the site. */
export function imageUrl(path: string): string {
  return `/api/public/img/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export function totalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}
