import { isBcvDateEffective, mayApplyBcvDate, parseBcvRate } from "./bcv";

// A key issued by Firecrawl itself (fc-…) calls its API directly, as on hosting outside Lovable;
// a Lovable connection key only works through the Lovable gateway. Mixing them fails sign-in.
export function firecrawlTarget(firecrawlKey: string | undefined, lovableKey: string | undefined) {
  if (!firecrawlKey) return null;
  if (firecrawlKey.startsWith("fc-")) {
    return { url: "https://api.firecrawl.dev/v2/scrape", headers: { Authorization: `Bearer ${firecrawlKey}` } };
  }
  if (!lovableKey) return null;
  return {
    url: "https://connector-gateway.lovable.dev/firecrawl/v2/scrape",
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": firecrawlKey },
  };
}

export async function refreshBcvRate() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // The failure notice is for admins only, so it lives outside the publicly readable settings.
  const noteError = async (message: string | null) => {
    const noted = await supabaseAdmin.from("store_admin_status").update({ bcv_error: message }).eq("id", true);
    if (noted.error) console.error("BCV status save failed:", noted.error.message);
  };
  const checkedAt = new Date().toISOString();
  try {
    // BCV's certificate chain fails direct verification, so the page is read through the Firecrawl connection.
    const target = firecrawlTarget(process.env["FIRECRAWL_API_KEY"], process.env["LOVABLE_API_KEY"]);
    if (!target) throw new Error("Firecrawl no está configurado.");
    const response = await fetch(target.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...target.headers },
      body: JSON.stringify({ url: "https://www.bcv.org.ve/", formats: ["rawHtml"], onlyMainContent: false, skipTlsVerification: true }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!response.ok) throw new Error(`Firecrawl [${response.status}]: ${(await response.text()).slice(0, 500)}`);
    const payload = (await response.json()) as { data?: { rawHtml?: string } };
    const html = payload.data?.rawHtml ?? "";
    if (html.length > 2_000_000) throw new Error("BCV: respuesta demasiado grande.");
    const { rate, valueDate } = parseBcvRate(html);
    if (!isBcvDateEffective(valueDate, new Date())) {
      // Published ahead of its value date: keep today's rate; a later run applies it once the date arrives.
      const noted = await supabaseAdmin.from("store_settings").update({ bcv_checked_at: checkedAt }).eq("id", true);
      if (noted.error) throw noted.error;
      await noteError(null);
      return { ok: true as const, applied: false as const, rate, valueDate };
    }
    const previous = await supabaseAdmin.from("store_settings").select("bcv_value_date").eq("id", true).single();
    if (previous.error) throw previous.error;
    if (!mayApplyBcvDate(valueDate, previous.data.bcv_value_date)) throw new Error("BCV: la fecha recibida es anterior a la guardada.");
    // The date filter also prevents a concurrent older refresh from replacing a newer rate.
    const saved = await supabaseAdmin.from("store_settings").update({
      bs_rate: rate, bcv_rate: rate, bcv_value_date: valueDate, bcv_checked_at: checkedAt,
    }).eq("id", true).or(`bcv_value_date.is.null,bcv_value_date.lte.${valueDate}`).select("id");
    if (saved.error) throw saved.error;
    if (!saved.data.length) throw new Error("BCV: ya se guardó una fecha posterior.");
    await noteError(null);
    return { ok: true as const, applied: true as const, rate, valueDate };
  } catch (error) {
    console.error("BCV refresh failed:", error instanceof Error ? error.message : "Unknown error");
    const message = "No se pudo consultar el BCV. Se conserva la última tasa guardada.";
    const saved = await supabaseAdmin.from("store_settings").update({ bcv_checked_at: checkedAt }).eq("id", true);
    if (saved.error) console.error("BCV check time save failed:", saved.error.message);
    await noteError(message);
    return { ok: false as const, error: message };
  }
}