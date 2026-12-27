import { afterEach, describe, expect, it, vi } from "vitest";
import { firecrawlTarget } from "@/lib/bcv.server";
import { usesDirectSignIn } from "@/lib/hosting";

const mocks = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: mocks.notify }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
import { sendOwnerNotice } from "@/lib/owner-notice.server";

const notice = { subject: "Nuevo pedido HVN-0001", text: "Pedido: HVN-0001", replyTo: "cliente@example.com" };
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("servicios fuera de Lovable", () => {
  it("consulta Firecrawl directamente con una clave propia y por la pasarela con una clave de conexión", () => {
    expect(firecrawlTarget("fc-abc", undefined)).toEqual({
      url: "https://api.firecrawl.dev/v2/scrape", headers: { Authorization: "Bearer fc-abc" },
    });
    expect(firecrawlTarget("lovc_abc", "lov")).toEqual({
      url: "https://connector-gateway.lovable.dev/firecrawl/v2/scrape",
      headers: { Authorization: "Bearer lov", "X-Connection-Api-Key": "lovc_abc" },
    });
    expect(firecrawlTarget("lovc_abc", undefined)).toBeNull();
    expect(firecrawlTarget(undefined, "lov")).toBeNull();
  });
  it("envía el aviso de pedido con Resend cuando no hay clave de Lovable", async () => {
    vi.stubEnv("LOVABLE_API_KEY", ""); vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("ORDER_NOTIFY_TO", "tienda@example.com"); vi.stubEnv("ORDER_NOTIFY_FROM", "Tienda <pedidos@example.com>");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await sendOwnerNotice(notice, "order-1");
    expect(mocks.notify).not.toHaveBeenCalled();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(new Headers(init.headers).get("Idempotency-Key")).toBe("order-1");
    expect(JSON.parse(String(init.body))).toEqual({
      from: "Tienda <pedidos@example.com>", to: ["tienda@example.com"],
      subject: notice.subject, text: notice.text, reply_to: notice.replyTo,
    });
  });
  it("sigue usando el correo de Lovable cuando su clave existe, aunque haya datos de Resend", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "lov"); vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("ORDER_NOTIFY_TO", "tienda@example.com"); vi.stubEnv("ORDER_NOTIFY_FROM", "pedidos@example.com");
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    await sendOwnerNotice(notice, "order-2");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.notify).toHaveBeenCalledWith(notice, { apiKey: "lov", idempotencyKey: "order-2" });
  });
  it("usa el inicio de sesión directo solo cuando la compilación lo indica", () => {
    expect(usesDirectSignIn("direct")).toBe(true);
    expect(usesDirectSignIn(undefined)).toBe(false);
    expect(usesDirectSignIn("lovable")).toBe(false);
  });
});
