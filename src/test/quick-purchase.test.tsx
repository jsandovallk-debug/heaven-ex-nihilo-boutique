import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductCard } from "@/components/ProductCard";
import { useCartStore } from "@/stores/cartStore";
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));
vi.mock("@/hooks/useSettings", async () => {
  const { DEFAULT_SITE_CONTENT } = await import("@/lib/site-content");
  return { useSettings: () => ({ bsRate: null, site: DEFAULT_SITE_CONTENT }) };
});
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
afterEach(() => { cleanup(); useCartStore.getState().clearCart(); });
describe("quick purchase", () => {
  it("requires a size and adds that size at the fixed retail price without exceeding stock", () => {
    useCartStore.getState().clearCart();
    render(<ProductCard product={{ id: "p", handle: "camisa", title: "Camisa", description: "", category: "", price: 35, isPublished: true, images: [], variants: [{ id: "s", size: "S", stock: 0 }, { id: "m", size: "M", stock: 1 }] }} />);
    expect(screen.getByRole("button", { name: "Elige talla" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /^S$/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /^M$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    expect(useCartStore.getState().items).toEqual([expect.objectContaining({ variantId: "m", size: "M", quantity: 1, price: 35 })]);
  });
});
