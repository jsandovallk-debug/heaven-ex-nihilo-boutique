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
  const scrape = (date: string) => vi.fn().mockImplementation(async () => new Response(JSON.stringify({ data: { rawHtml: `<div id="dolar"><strong> 949,22260000 </strong></div>Fecha Valor: <span content="${date}T00:00:00-04:00">x</span>` } })));
  it("no cambia la tasa de pagos con una fecha valor futura y la aplica al llegar", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "k"); vi.stubEnv("FIRECRAWL_API_KEY", "k");
    vi.useFakeTimers({ now: new Date("2026-12-27T05:10:00Z") });
    vi.stubGlobal("fetch", scrape("2026-12-28"));
    mocks.update.mockReset().mockReturnValue({ eq: () => Promise.resolve({ error: null }) });
    expect(await refreshBcvRate()).toEqual({ ok: true, applied: false, rate: 949.2226, valueDate: "2026-12-28" });
    expect(mocks.update.mock.calls.every(([row]) => !("bs_rate" in row))).toBe(true);

    vi.setSystemTime(new Date("2026-12-28T04:05:00Z"));
    mocks.previous.mockResolvedValue({ data: { bcv_value_date: null }, error: null });
    mocks.update.mockReset().mockReturnValue({ eq: () => ({ or: () => ({ select: () => Promise.resolve({ data: [{ id: true }], error: null }) }) }) });
    expect(await refreshBcvRate()).toMatchObject({ ok: true, applied: true, rate: 949.2226 });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ bs_rate: 949.2226, bcv_value_date: "2026-12-28" }));
    vi.useRealTimers(); vi.unstubAllEnvs();
  });
});
