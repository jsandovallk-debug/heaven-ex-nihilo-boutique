import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Database } from "@/integrations/supabase/types";
export function CustomerFields({
  profile,
}: {
  profile: Database["public"]["Tables"]["profiles"]["Row"];
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {[
        ["full_name", "Nombre y apellido", profile.full_name, 2, 120],
        ["phone", "Teléfono", profile.phone, 7, 30],
        ["identity_document", "Cédula o RIF", profile.identity_document, 4, 30],
        ["shipping_state", "Estado de envío", profile.shipping_state, 2, 100],
        ["shipping_city", "Ciudad", profile.shipping_city, 2, 100],
        ["zoom_office", "Oficina ZOOM", profile.zoom_office, 2, 200],
      ].map(([name, label, value, min, max]) => (
        <div key={String(name)} className="space-y-2">
          <Label htmlFor={String(name)}>{label}</Label>
          <Input
            id={String(name)}
            name={String(name)}
            defaultValue={String(value)}
            required
            minLength={Number(min)}
            maxLength={Number(max)}
          />
        </div>
      ))}
      <div className="sm:col-span-2 space-y-2">
        <Label htmlFor="shipping_address">Dirección de entrega / dirección de la oficina</Label>
        <Textarea
          id="shipping_address"
          name="shipping_address"
          defaultValue={profile.shipping_address}
          required
          minLength={5}
          maxLength={500}
        />
      </div>
      <div className="sm:col-span-2 rounded-2xl bg-secondary p-4 text-sm">
        <p>
          Escribe la oficina donde deseas retirar tu envío. Confirma su nombre y dirección en el
          buscador oficial.
        </p>
        <a
          href="https://zoom.red/consulta-de-oficinas-personas/"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block font-semibold underline underline-offset-4"
        >
          Ver oficinas en ZOOM ↗
        </a>
        <p className="mt-2 text-xs text-muted-foreground">
          La selección es manual; no está sincronizada con ZOOM. Confirma costo y disponibilidad con
          la tienda antes de pagar.
        </p>
      </div>
    </div>
  );
}
