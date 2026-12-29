import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { SiteContent } from "@/lib/site-content";
import type { ShippingCompany } from "@/lib/delivery";
export function DeliveryFields({ site, onChange }: { site: SiteContent; onChange: (site: SiteContent) => void }) {
  const delivery = site.delivery;
  const patch = (change: Partial<SiteContent["delivery"]>) => onChange({ ...site, delivery: { ...delivery, ...change } });
  const update = (id: string, change: Partial<ShippingCompany>) => patch({ carriers: delivery.carriers.map((c) => c.id === id ? { ...c, ...change } : c) });
  return <div className="space-y-8">
    <div><h2 className="text-2xl font-bold">Empresas y modalidades de entrega</h2><p className="mt-2 text-sm text-muted-foreground">Agrega, renombra, desactiva o elimina empresas. Los pedidos ya realizados conservan su empresa y rastreo.</p></div>
    <div className="flex items-center gap-3"><Switch id="homeEnabled" checked={delivery.homeEnabled} onCheckedChange={(homeEnabled) => patch({ homeEnabled })} /><Label htmlFor="homeEnabled">Permitir entrega a domicilio / dirección particular</Label></div>
    <div className="flex items-center gap-3"><Switch id="pickupEnabled" checked={delivery.pickupEnabled} onCheckedChange={(pickupEnabled) => patch({ pickupEnabled })} /><Label htmlFor="pickupEnabled">Permitir retiro en persona (se elige al pagar)</Label></div>
    <div className="grid gap-5 sm:grid-cols-2">
      {([ ["officeLabel", "Nombre de retiro en oficina"], ["homeLabel", "Nombre de entrega a domicilio"], ["pickupLabel", "Nombre de retiro en persona"], ["notesLabel", "Nombre del campo de referencia"] ] as const).map(([key, label]) => <div key={key} className="space-y-2"><Label htmlFor={key}>{label}</Label><Input id={key} value={delivery[key]} maxLength={100} onChange={(e) => patch({ [key]: e.target.value })} /></div>)}
    </div>
    <div className="space-y-2"><Label htmlFor="deliveryAdvice">Indicaciones de entrega</Label><Textarea id="deliveryAdvice" value={delivery.advice} maxLength={500} onChange={(e) => patch({ advice: e.target.value })} /></div>
    <div className="space-y-2"><Label htmlFor="pickupAdvice">Indicaciones de retiro en persona</Label><Textarea id="pickupAdvice" value={delivery.pickupAdvice} maxLength={500} placeholder="Lugar, horario o cómo se coordina la entrega" onChange={(e) => patch({ pickupAdvice: e.target.value })} /><p className="text-xs text-muted-foreground">El cliente lo ve al elegir retiro en persona. Si lo dejas vacío, verá que coordinarán con él el lugar y la hora.</p></div>
    <p className="text-sm text-muted-foreground">{delivery.carriers.length} empresas · {delivery.carriers.filter((c) => c.enabled).length} activas. Los enlaces son opcionales; no se inventan oficinas, costos ni plazos.</p>
    {delivery.carriers.map((company) => <fieldset key={company.id} className="space-y-4 rounded-2xl border p-5">
      <legend className="px-2 text-sm font-bold">{company.name || "Nueva empresa"}</legend>
      <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><Switch id={`enabled-${company.id}`} checked={company.enabled} onCheckedChange={(enabled) => update(company.id, { enabled })} /><Label htmlFor={`enabled-${company.id}`}>Empresa activa</Label></div><button type="button" className="text-sm text-destructive underline" aria-label={`Eliminar ${company.name || "empresa"}`} onClick={() => patch({ carriers: delivery.carriers.filter((c) => c.id !== company.id) })}>Eliminar</button></div>
      {([ ["name", "Nombre de la empresa"], ["officesUrl", "Enlace para consultar oficinas"], ["trackingUrl", "Enlace de rastreo"], ["trackingLabel", "Texto del botón de rastreo"] ] as const).map(([key, label]) => <div key={key} className="space-y-2"><Label htmlFor={`${key}-${company.id}`}>{label} · {company.name || "Nueva empresa"}</Label><Input id={`${key}-${company.id}`} value={company[key]} maxLength={key.endsWith("Url") ? 300 : 80} onChange={(e) => update(company.id, { [key]: e.target.value })} /></div>)}
    </fieldset>)}
    <button type="button" className="rounded-full border border-foreground px-5 py-3 text-sm font-semibold" onClick={() => patch({ carriers: [...delivery.carriers, { id: crypto.randomUUID(), name: "", enabled: true, officesUrl: "", trackingUrl: "", trackingLabel: "" }] })}>Agregar empresa</button>
  </div>;
}
