import { describe, expect, it } from "vitest";
import { formatOrderNumber } from "@/lib/order-number";

describe("owner's order number format", () => {
  it("uses HVN and at least four digits without truncating larger orders", () => {
    expect(formatOrderNumber(1)).toBe("HVN-0001");
    expect(formatOrderNumber(2)).toBe("HVN-0002");
    expect(formatOrderNumber(9999)).toBe("HVN-9999");
    expect(formatOrderNumber(10000)).toBe("HVN-10000");
  });
  it("does not invent numbers when one is unavailable", () => {
    for (const value of [null, undefined, 0, -1, 1.5, NaN])
      expect(formatOrderNumber(value)).toBe("Por asignar");
  });
});