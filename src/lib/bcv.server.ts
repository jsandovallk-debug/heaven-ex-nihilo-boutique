import { mayApplyBcvDate, parseBcvRate } from "./bcv";

export async function refreshBcvRate() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const checkedAt = new Date().toISOString();
  try {
    const response = await fetch("https://www.bcv.org.ve/", {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`BCV HTTP ${response.status}`);
    const html = await response.text();
    if (html.length > 2_000_000) throw new Error("BCV: respuesta demasiado grande.");
    const { rate, valueDate } = parseBcvRate(html);
    const previous = await supabaseAdmin.from("store_settings").select("bcv_value_date").eq("id", true).single();
    if (previous.error) throw previous.error;
    if (!mayApplyBcvDate(valueDate, previous.data.bcv_value_date)) throw new Error("BCV: la fecha recibida es anterior a la guardada.");
    // The date filter also prevents a concurrent older refresh from replacing a newer rate.
    const saved = await supabaseAdmin.from("store_settings").update({
      bs_rate: rate, bcv_rate: rate, bcv_value_date: valueDate, bcv_checked_at: checkedAt, bcv_error: null,
    }).eq("id", true).or(`bcv_value_date.is.null,bcv_value_date.lte.${valueDate}`).select("id");
    if (saved.error) throw saved.error;
    if (!saved.data.length) throw new Error("BCV: ya se guardó una fecha posterior.");
    return { ok: true as const, rate, valueDate };
  } catch (error) {
    console.error("BCV refresh failed:", error instanceof Error ? error.message : "Unknown error");
    const message = "No se pudo consultar el BCV. Se conserva la última tasa guardada.";
    const saved = await supabaseAdmin.from("store_settings").update({ bcv_checked_at: checkedAt, bcv_error: message }).eq("id", true);
    if (saved.error) console.error("BCV error status save failed:", saved.error.message);
    return { ok: false as const, error: message };
  }
}