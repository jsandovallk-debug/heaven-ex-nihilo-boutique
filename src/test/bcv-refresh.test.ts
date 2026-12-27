import { afterEach, describe, expect, it, vi } from "vitest";
import { refreshBcvRate } from "@/lib/bcv.server";

const mocks = vi.hoisted(() => ({ update: vi.fn(), previous: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      select: () => ({ eq: () => ({ single: mocks.previous }) }),
      update: mocks.update,
    }),
  },
}));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
describe("conservación de tasa BCV", () => {
  it("conserva la tasa guardada cuando falla la conexión", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("certificate failure")));
    mocks.update.mockReturnValue({ eq: () => Promise.resolve({ error: null }) });
    const result = await refreshBcvRate();
    expect(result.ok).toBe(false);
    expect(mocks.update).toHaveBeenCalledWith({ bcv_checked_at: expect.any(String), bcv_error: expect.any(String) });
    expect(mocks.update.mock.calls.at(-1)?.[0]).not.toHaveProperty("bs_rate");
  });
});