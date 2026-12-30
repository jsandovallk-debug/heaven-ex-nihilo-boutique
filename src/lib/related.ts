import { totalStock, type Product } from "./catalog";

/**
 * Garments suggested under a product: same collection first, then same category, then the rest,
 * with available garments ahead of sold-out ones inside each group.
 */
export function relatedProducts(product: Product, all: Product[], count: number): Product[] {
  const rank = (other: Product) => {
    const sameCollection = product.collectionId != null && other.collectionId === product.collectionId;
    const sameCategory = product.category !== "" && other.category === product.category;
    return (sameCollection ? 4 : 0) + (sameCategory ? 2 : 0) + (totalStock(other) > 0 ? 1 : 0);
  };
  return all
    .filter((other) => other.id !== product.id && !other.workshopOnly)
    .map((other, index) => ({ other, index, score: rank(other) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, count))
    .map((entry) => entry.other);
}
