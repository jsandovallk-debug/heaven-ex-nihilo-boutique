import { describe, expect, it } from "vitest";
import { formatCheckoutUrl } from "@/stores/cartStore";

describe("checkout link", () => {
  it("always carries channel=online_store so checkout opens without a password", () => {
    const url = new URL(formatCheckoutUrl("https://example.myshopify.com/cart/c/abc?key=1"));
    expect(url.searchParams.get("channel")).toBe("online_store");
    expect(url.searchParams.get("key")).toBe("1");
  });
});
