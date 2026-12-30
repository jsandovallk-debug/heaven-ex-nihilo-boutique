import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, Toggle, legendClass, usePatch, type EditorProps } from "@/components/SiteContentEditor";
import { RELATED_COUNTS } from "@/lib/site-content";

export function ProductPageFields(props: EditorProps) {
  const patch = usePatch(props);
  const page = props.site.productPage;
  return (
    <>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Ficha de la prenda</legend>
        <Toggle id="pageQuantity" label="Mostrar selector de cantidad (+ / −)" checked={page.quantity} onChange={(quantity) => patch("productPage", { quantity })} />
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Cuidado de la prenda</legend>
        <Toggle id="pageCareEnabled" label="Mostrar el bloque de cuidado en la ficha" checked={page.careEnabled} onChange={(careEnabled) => patch("productPage", { careEnabled })} />
        <Field id="pageCareTitle" label="Título del bloque de cuidado"><Input id="pageCareTitle" maxLength={60} value={page.careTitle} onChange={(e) => patch("productPage", { careTitle: e.target.value })} /></Field>
        <Field id="pageCareBody" label="Instrucciones de cuidado" hint="Una instrucción por línea. Se muestran iguales en todas las prendas."><Textarea id="pageCareBody" rows={6} maxLength={2000} value={page.careBody} onChange={(e) => patch("productPage", { careBody: e.target.value })} /></Field>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Prendas sugeridas</legend>
        <Toggle id="pageRelatedEnabled" label="Mostrar prendas sugeridas debajo de la ficha" checked={page.relatedEnabled} onChange={(relatedEnabled) => patch("productPage", { relatedEnabled })} />
        <Field id="pageRelatedTitle" label="Título de las prendas sugeridas"><Input id="pageRelatedTitle" maxLength={60} value={page.relatedTitle} onChange={(e) => patch("productPage", { relatedTitle: e.target.value })} /></Field>
        <Field id="pageRelatedCount" label="Cuántas prendas sugerir" hint="Primero las de la misma colección, luego las de la misma categoría.">
          <Select value={String(page.relatedCount)} onValueChange={(value) => patch("productPage", { relatedCount: RELATED_COUNTS.find((n) => n === Number(value)) ?? 4 })}>
            <SelectTrigger id="pageRelatedCount"><SelectValue /></SelectTrigger>
            <SelectContent>{RELATED_COUNTS.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
      </fieldset>
    </>
  );
}
