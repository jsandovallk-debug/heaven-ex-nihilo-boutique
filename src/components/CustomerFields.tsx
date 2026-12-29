import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSettings } from "@/hooks/useSettings";
import type { Database } from "@/integrations/supabase/types";
/** `allowPickup` is set only while paying: in-person pickup is chosen per order and never saved to the profile. */
export function CustomerFields({ profile, allowPickup = false, onModeChange }: { profile: Database["public"]["Tables"]["profiles"]["Row"]; allowPickup?: boolean; onModeChange?: (mode: string) => void }) {
  const { site } = useSettings();
  const delivery = site.delivery;
  const companies = delivery.carriers.filter((c) => c.enabled);
  const offersPickup = allowPickup && delivery.pickupEnabled;
  const [mode, setModeState] = useState(profile.delivery_mode === "home" && delivery.homeEnabled ? "home" : "office");
  // Do not silently substitute a deleted company from a saved profile.
  const [carrier, setCarrier] = useState(companies.some((c) => c.id === profile.carrier_id) ? profile.carrier_id : "");
  const company = companies.find((c) => c.id === carrier);
  const pickup = mode === "pickup";
  const setMode = (next: string) => { setModeState(next); onModeChange?.(next); };
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {[
        ["full_name", "Nombre y apellido", profile.full_name, 2, 120],
        ["phone", "Teléfono", profile.phone, 7, 30],
        ["identity_document", "Cédula o RIF", profile.identity_document, 4, 30],
        ...(pickup ? [] : [
          ["shipping_state", "Estado de envío", profile.shipping_state, 2, 100],
          ["shipping_city", "Ciudad", profile.shipping_city, 2, 100],
        ]),
      ].map(([name, label, value, min, max]) => (
        <div key={String(name)} className="space-y-2">
          <Label htmlFor={String(name)}>{label}</Label>
          <Input id={String(name)} name={String(name)} defaultValue={String(value)} required minLength={Number(min)} maxLength={Number(max)} />
        </div>
      ))}
      <div className="space-y-2">
        <Label htmlFor="delivery_mode">Modalidad de entrega</Label>
        <Select value={mode} onValueChange={setMode}>
          <SelectTrigger id="delivery_mode"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="office">{delivery.officeLabel}</SelectItem>
            {delivery.homeEnabled && <SelectItem value="home">{delivery.homeLabel}</SelectItem>}
            {offersPickup && <SelectItem value="pickup">{delivery.pickupLabel}</SelectItem>}
          </SelectContent>
        </Select>
        <input type="hidden" name="delivery_mode" value={mode} />
      </div>
      {!pickup && <div className="space-y-2">
        <Label htmlFor="carrier_id">Empresa de envío</Label>
        <Select value={carrier} onValueChange={setCarrier}>
          <SelectTrigger id="carrier_id"><SelectValue placeholder="Elige una empresa" /></SelectTrigger>
          <SelectContent>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
        {!company && <p className="text-xs text-muted-foreground">{companies.length ? "Elige una empresa disponible antes de guardar o pagar." : "Ahora no hay empresas de envío disponibles. Escríbenos antes de pagar."}</p>}
      </div>}
      {mode === "office" && (
        <div className="space-y-2">
          <Label htmlFor="zoom_office">Oficina / agencia de retiro</Label>
          <Input id="zoom_office" name="zoom_office" defaultValue={profile.zoom_office} required minLength={2} maxLength={200} />
        </div>
      )}
      {!pickup && <input type="hidden" name="carrier_id" value={carrier} />}
      {mode === "home" && <input type="hidden" name="zoom_office" value="" />}
      {!pickup && <div className="sm:col-span-2 space-y-2">
        <Label htmlFor="shipping_address">{mode === "home" ? "Dirección particular / domicilio" : "Dirección de la oficina / agencia"}</Label>
        <Textarea id="shipping_address" name="shipping_address" defaultValue={profile.shipping_address} required minLength={5} maxLength={500} />
      </div>}
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor="delivery_notes">{delivery.notesLabel} <span className="text-muted-foreground">(opcional)</span></Label>
        <Textarea id="delivery_notes" name="delivery_notes" defaultValue={profile.delivery_notes} maxLength={500} rows={2} />
      </div>
      <div className="sm:col-span-2 rounded-2xl bg-secondary p-4 text-sm">
        {pickup && <p className="whitespace-pre-line font-semibold">{delivery.pickupAdvice || "Coordinaremos contigo el lugar y la hora de entrega."}</p>}
        {mode === "office" && company?.officesUrl && <a href={company.officesUrl} target="_blank" rel="noopener noreferrer" className="inline-block font-semibold underline underline-offset-4">Ver oficinas en {company.name} ↗</a>}
        {!pickup && delivery.advice && <p className="mt-2 text-xs text-muted-foreground">{delivery.advice}</p>}
      </div>
    </div>
  );
}
