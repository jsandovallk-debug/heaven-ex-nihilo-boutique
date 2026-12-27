import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, Toggle, addButton, iconButton, legendClass, usePatch, type EditorProps } from "@/components/SiteContentEditor";
import { MAX_STEPS } from "@/lib/site-content";

export function AboutFields(props: EditorProps) {
  const patch = usePatch(props);
  const { about } = props.site;
  return (
    <>
      <p className="text-sm text-muted-foreground">Presenta tu marca en la página principal y en su propia página. Los textos iniciales recogen tu mensaje de marca venezolana, propósito, calidad, atención y precio. Puedes ampliarlos o cambiarlos. El nombre y la posición del enlace se cambian en Menú.</p>
      <Toggle id="aboutEnabled" label="Mostrar Quiénes somos en inicio y en su página" checked={about.enabled} onChange={(enabled) => patch("about", { enabled })} />
      <fieldset className="space-y-5">
        <legend className={legendClass}>Presentación de la marca</legend>
        <Field id="aboutEyebrow" label="Frase sobre el título"><Input id="aboutEyebrow" maxLength={80} value={about.eyebrow} onChange={(e) => patch("about", { eyebrow: e.target.value })} /></Field>
        <Field id="aboutTitle" label="Título de Quiénes somos"><Input id="aboutTitle" maxLength={80} value={about.title} onChange={(e) => patch("about", { title: e.target.value })} /></Field>
        <Field id="aboutBody" label="Historia o presentación de la marca" hint="Separa los párrafos con una línea en blanco. Hasta 6.000 caracteres."><Textarea id="aboutBody" rows={9} maxLength={6000} value={about.body} onChange={(e) => patch("about", { body: e.target.value })} /></Field>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Pilares o valores</legend>
        <Field id="aboutPillarsTitle" label="Título del bloque de valores"><Input id="aboutPillarsTitle" maxLength={80} value={about.pillarsTitle} onChange={(e) => patch("about", { pillarsTitle: e.target.value })} /></Field>
        {about.pillars.map((pillar, index) => (
          <div key={index} className="space-y-4 border border-border p-4">
            <Field id={`aboutPillarTitle-${index}`} label={`Título del valor ${index + 1}`}><Input id={`aboutPillarTitle-${index}`} maxLength={60} value={pillar.title} onChange={(e) => patch("about", { pillars: about.pillars.map((v, i) => i === index ? { ...v, title: e.target.value } : v) })} /></Field>
            <Field id={`aboutPillarText-${index}`} label={`Texto del valor ${index + 1}`}><Textarea id={`aboutPillarText-${index}`} rows={2} maxLength={400} value={pillar.text} onChange={(e) => patch("about", { pillars: about.pillars.map((v, i) => i === index ? { ...v, text: e.target.value } : v) })} /></Field>
            <button type="button" className={iconButton} aria-label={`Quitar valor ${index + 1}`} onClick={() => patch("about", { pillars: about.pillars.filter((_, i) => i !== index) })}><Trash2 className="size-4" /></button>
          </div>
        ))}
        {about.pillars.length < MAX_STEPS && <button type="button" className={addButton} onClick={() => patch("about", { pillars: [...about.pillars, { title: "Nuevo valor", text: "" }] })}><Plus className="size-4" />Añadir valor</button>}
        <p className="text-xs text-muted-foreground">Hasta seis valores. Quita todos si prefieres mostrar solo la historia.</p>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Botón final</legend>
        <Field id="aboutButtonLabel" label="Texto del botón de Quiénes somos" hint="Déjalo vacío para ocultar el botón."><Input id="aboutButtonLabel" maxLength={40} value={about.buttonLabel} onChange={(e) => patch("about", { buttonLabel: e.target.value })} /></Field>
        <Field id="aboutButtonTarget" label="Destino del botón">
          <Select value={about.buttonTarget} onValueChange={(value) => patch("about", { buttonTarget: value === "whatsapp" ? "whatsapp" : "catalog" })}>
            <SelectTrigger id="aboutButtonTarget"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="catalog">Catálogo</SelectItem><SelectItem value="whatsapp">WhatsApp</SelectItem></SelectContent>
          </Select>
        </Field>
        <p className="text-xs text-muted-foreground">WhatsApp utiliza el número de General; sin un número configurado no se muestra ese botón. El título y la descripción al compartir esta página se cambian en Buscadores.</p>
      </fieldset>
    </>
  );
}