import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { addButton, Field, hintClass, iconButton, legendClass, Toggle, usePatch, type EditorProps } from "@/components/SiteContentEditor";
import { formatPrice } from "@/lib/format";
import { formatOrderNumber } from "@/lib/order-number";
import {
  cleanPrefix,
  DEFAULT_THEME,
  DESIGN_FORMATS,
  FILTER_KEYS,
  FONT_KEYS,
  FONTS,
  MAX_EXTRA_LINKS,
  resolvePalette,
  SEO_KEYS,
  themeProblem,
  type FilterKey,
  type SeoKey,
  type SiteTheme,
} from "@/lib/site-extras";

function Choice<T extends string>({
  id,
  label,
  hint,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(next) => onChange(next as T)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && <p className={hintClass}>{hint}</p>}
    </div>
  );
}

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}

function Amount({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <Field id={id} label={label} hint={`Entre ${min} y ${max}.`}>
      <Input id={id} type="number" inputMode="numeric" min={min} max={max} value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.value === "" ? Number.NaN : Number(e.target.value))} />
    </Field>
  );
}

const SIZE_OPTIONS = [
  { value: "small", label: "Pequeño" },
  { value: "medium", label: "Mediano" },
  { value: "large", label: "Grande" },
] as const;
const FONT_OPTIONS = FONT_KEYS.map((key) => ({ value: key, label: FONTS[key].label }));

const COLOR_FIELDS = [
  { key: "background", label: "Color de fondo" },
  { key: "text", label: "Color del texto" },
  { key: "button", label: "Color de botones" },
  { key: "border", label: "Color de líneas y bordes" },
] as const;

export function ThemeFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const theme = site.theme;
  const set = (change: Partial<SiteTheme>) => patch("theme", change);
  const palette = resolvePalette(theme);
  const problem = themeProblem(theme);
  return (
    <>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Colores</legend>
        <div className="pt-3">
          <Choice id="themeMode" label="Estilo general" value={theme.mode}
            options={[{ value: "light", label: "Claro · fondo blanco" }, { value: "dark", label: "Oscuro · fondo negro" }]}
            // A black logo disappears on a dark page, so it is turned white together with the mode.
            onChange={(mode) => set({ mode, invertLogo: mode === "dark" })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {COLOR_FIELDS.map(({ key, label }) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`theme-${key}`}>{label}</Label>
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <input id={`theme-${key}`} type="color" value={palette[key]} onChange={(e) => set({ [key]: e.target.value })}
                  className="h-11 w-14 cursor-pointer border border-border bg-background p-1" />
                <span className="text-sm">
                  {theme[key] ? theme[key] : "El del estilo general"}
                  {theme[key] && (
                    <button type="button" className="ml-3 underline underline-offset-4" onClick={() => set({ [key]: "" })}>
                      Quitar {label.toLowerCase()}
                    </button>
                  )}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="border border-border p-4" style={{ backgroundColor: palette.background, color: palette.text, borderColor: palette.border }}>
          <p className="text-sm font-semibold">Así se verá tu tienda</p>
          <p className="mt-1 text-xs">Texto de ejemplo sobre el fondo elegido.</p>
          <span className="mt-3 inline-flex min-h-9 items-center rounded-full px-4 text-xs font-semibold" style={{ backgroundColor: palette.button, color: palette.buttonText }}>
            Botón de ejemplo
          </span>
        </div>
        {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
        <button type="button" className={addButton}
          onClick={() => set({ mode: "light", background: "", text: "", button: "", border: "", invertLogo: false })}>
          Volver al blanco y negro original
        </button>
        <Toggle id="themeInvertLogo" label="Mostrar el logo en blanco (para fondos oscuros)" checked={theme.invertLogo} onChange={(invertLogo) => set({ invertLogo })} />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className={legendClass}>Letras</legend>
        <div className="grid gap-4 pt-3 sm:grid-cols-2">
          <Choice id="themeFontBody" label="Tipo de letra de los textos" value={theme.fontBody} options={FONT_OPTIONS} onChange={(fontBody) => set({ fontBody })} />
          <Choice id="themeFontHeading" label="Tipo de letra de los títulos" value={theme.fontHeading} options={FONT_OPTIONS} onChange={(fontHeading) => set({ fontHeading })} />
          <Choice id="themeNavSize" label="Tamaño de letra del menú" value={theme.navSize} options={SIZE_OPTIONS} onChange={(navSize) => set({ navSize })} />
          <Choice id="themeHeadingSize" label="Tamaño de los títulos" value={theme.headingSize} options={SIZE_OPTIONS} onChange={(headingSize) => set({ headingSize })} />
          <Choice id="themeFooterSize" label="Tamaño de letra del pie de página" value={theme.footerSize} options={SIZE_OPTIONS} onChange={(footerSize) => set({ footerSize })} />
        </div>
        <button type="button" className={addButton}
          onClick={() => set({ fontBody: DEFAULT_THEME.fontBody, fontHeading: DEFAULT_THEME.fontHeading, navSize: "medium", headingSize: "medium", footerSize: "medium" })}>
          Volver a las letras originales
        </button>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className={legendClass}>Tamaño del logo y franja animada</legend>
        <div className="grid gap-4 pt-3 sm:grid-cols-2">
          <Choice id="themeHeaderLogo" label="Logo de la barra superior" value={theme.headerLogo} options={SIZE_OPTIONS} onChange={(headerLogo) => set({ headerLogo })} />
          <Choice id="themeFooterLogo" label="Logo del pie de página" value={theme.footerLogo} options={SIZE_OPTIONS} onChange={(footerLogo) => set({ footerLogo })} />
          <Choice id="themeBarSpeed" label="Velocidad de la franja animada" value={theme.barSpeed}
            options={[{ value: "slow", label: "Lenta" }, { value: "normal", label: "Normal" }, { value: "fast", label: "Rápida" }]}
            onChange={(barSpeed) => set({ barSpeed })} />
          <Field id="themeSeparator" label="Símbolo entre los avisos de la franja" hint="Hasta 3 caracteres. Vacío = sin símbolo.">
            <Input id="themeSeparator" maxLength={3} value={theme.separator} onChange={(e) => set({ separator: e.target.value })} />
          </Field>
        </div>
      </fieldset>
    </>
  );
}

export function NavFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const { items } = site.nav;
  const setItem = (index: number, change: Partial<(typeof items)[number]>) =>
    patch("nav", { items: items.map((item, i) => (i === index ? { ...item, ...change } : item)) });
  const move = (index: number, by: number) => {
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(index + by, 0, moved);
    patch("nav", { items: next });
  };
  const links = site.footer.links;
  const setLinks = (next: typeof links) => patch("footer", { links: next });
  return (
    <>
      <fieldset className="space-y-4">
        <legend className={legendClass}>Enlaces del menú</legend>
        <p className="pt-3 text-sm text-muted-foreground">
          Cambia el nombre, el orden o la visibilidad de cada enlace en la barra superior y en el pie de página. Ocultar un enlace no
          elimina la página.
        </p>
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li key={item.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border border-border p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
              <Field id={`nav-${item.key}`} label={`Nombre del enlace ${index + 1}`}>
                <Input id={`nav-${item.key}`} maxLength={24} value={item.label} onChange={(e) => setItem(index, { label: e.target.value })} />
              </Field>
              <div className="flex min-h-9 items-center gap-2">
                <Switch id={`nav-${item.key}-visible`} checked={item.visible} onCheckedChange={(visible) => setItem(index, { visible })} />
                <Label htmlFor={`nav-${item.key}-visible`} className="text-xs">Visible</Label>
              </div>
              <div className="col-span-2 flex gap-2 sm:col-span-1">
                <button type="button" className={iconButton} disabled={index === 0} aria-label={`Subir ${item.label}`} onClick={() => move(index, -1)}>
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" className={iconButton} disabled={index === items.length - 1} aria-label={`Bajar ${item.label}`} onClick={() => move(index, 1)}>
                  <ArrowDown className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <Toggle id="navShowAdmin" label="Mostrar el enlace Administración en el pie de página" checked={site.nav.showAdmin} onChange={(showAdmin) => patch("nav", { showAdmin })} />
        {!site.nav.showAdmin && <p className={hintClass}>Podrás seguir entrando al panel escribiendo /admin al final de la dirección de tu tienda.</p>}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className={legendClass}>Otras redes y enlaces del pie</legend>
        <p className="pt-3 text-sm text-muted-foreground">Además de Instagram, TikTok y Facebook. Por ejemplo YouTube, Telegram o X.</p>
        {links.map((extra, index) => (
          <div key={index} className="grid gap-3 border border-border p-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:items-end">
            <Field id={`extra-label-${index}`} label={`Nombre de la red ${index + 1}`}>
              <Input id={`extra-label-${index}`} maxLength={30} value={extra.label} onChange={(e) => setLinks(links.map((l, i) => (i === index ? { ...l, label: e.target.value } : l)))} />
            </Field>
            <Field id={`extra-href-${index}`} label={`Enlace de la red ${index + 1}`}>
              <Input id={`extra-href-${index}`} inputMode="url" placeholder="https://" maxLength={300} value={extra.href} onChange={(e) => setLinks(links.map((l, i) => (i === index ? { ...l, href: e.target.value } : l)))} />
            </Field>
            <button type="button" className={iconButton} aria-label={`Quitar la red ${index + 1}`} onClick={() => setLinks(links.filter((_, i) => i !== index))}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        {links.length < MAX_EXTRA_LINKS && (
          <button type="button" className={addButton} onClick={() => setLinks([...links, { label: "", href: "" }])}>
            <Plus className="size-4" /> Añadir red o enlace
          </button>
        )}
      </fieldset>
    </>
  );
}

const FILTER_LABELS: Record<FilterKey, string> = {
  search: "Buscador",
  collection: "Colección",
  category: "Categoría",
  size: "Talla",
  color: "Color",
  price: "Precio",
  available: "Solo disponibles",
  sort: "Orden",
};
const SORT_LABELS = [
  { value: "colecciones", label: "Por colección" },
  { value: "recientes", label: "Más recientes" },
  { value: "precio-menor", label: "Precio: menor a mayor" },
  { value: "precio-mayor", label: "Precio: mayor a menor" },
] as const;

export function CatalogViewFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const view = site.catalogView;
  return (
    <>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Prendas por fila</legend>
        <div className="grid gap-4 pt-3 sm:grid-cols-2">
          <Choice id="catalogColumnsDesktop" label="Prendas por fila en computadora" value={String(view.columnsDesktop) as "2" | "3" | "4"}
            options={[{ value: "2", label: "2 prendas" }, { value: "3", label: "3 prendas" }, { value: "4", label: "4 prendas" }]}
            onChange={(value) => patch("catalogView", { columnsDesktop: Number(value) as 2 | 3 | 4 })} />
          <Choice id="catalogColumnsMobile" label="Prendas por fila en teléfono" value={String(view.columnsMobile) as "1" | "2"}
            options={[{ value: "1", label: "1 prenda" }, { value: "2", label: "2 prendas" }]}
            onChange={(value) => patch("catalogView", { columnsMobile: Number(value) as 1 | 2 })} />
        </div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className={legendClass}>Filtros del catálogo</legend>
        <p className="pt-3 text-sm text-muted-foreground">Marca los filtros que quieres ofrecer a tus clientes.</p>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {FILTER_KEYS.map((key) => (
            <Check key={key} id={`catalogFilter-${key}`} label={`Mostrar ${FILTER_LABELS[key]}`} checked={view.filters[key]}
              onChange={(checked) => patch("catalogView", { filters: { ...view.filters, [key]: checked } })} />
          ))}
        </div>
        <Choice id="catalogDefaultSort" label="Orden al abrir el catálogo" value={view.defaultSort} options={SORT_LABELS}
          onChange={(defaultSort) => patch("catalogView", { defaultSort })} />
      </fieldset>
      <fieldset className="space-y-4">
        <legend className={legendClass}>Fotos de las prendas</legend>
        <div className="space-y-3 pt-3">
          <Toggle id="catalogHoverBack" label="Mostrar la segunda foto al pasar el cursor (computadora)" checked={view.hoverBack} onChange={(hoverBack) => patch("catalogView", { hoverBack })} />
          <Toggle id="catalogZoom" label="Mostrar el botón de lupa para ampliar fotos" checked={view.zoom} onChange={(zoom) => patch("catalogView", { zoom })} />
        </div>
      </fieldset>
    </>
  );
}

export function OrderFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const { orders, whatsapp, price } = site;
  return (
    <>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Número de pedido</legend>
        <div className="pt-3">
          <Field id="orderPrefix" label="Letras antes del número de pedido" hint={`Hasta 6 letras o números. Los pedidos se verán así: ${formatOrderNumber(1, cleanPrefix(orders.prefix) || "HVN")}. La numeración no se reinicia.`}>
            <Input id="orderPrefix" className="max-w-48" maxLength={6} value={orders.prefix} onChange={(e) => patch("orders", { prefix: cleanPrefix(e.target.value) })} />
          </Field>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Rastreo del envío</legend>
        <div className="space-y-5 pt-3">
          <Field id="orderTrackingUrl" label="Enlace para rastrear el envío" hint="Se abre en otra pestaña desde Mi cuenta cuando el pedido tiene guía.">
            <Input id="orderTrackingUrl" inputMode="url" maxLength={300} value={orders.trackingUrl} onChange={(e) => patch("orders", { trackingUrl: e.target.value })} />
          </Field>
          <Field id="orderTrackingLabel" label="Texto del botón de rastreo">
            <Input id="orderTrackingLabel" maxLength={40} value={orders.trackingLabel} onChange={(e) => patch("orders", { trackingLabel: e.target.value })} />
          </Field>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Precios</legend>
        <div className="grid gap-4 pt-3 sm:grid-cols-2">
          <Choice id="priceFormat" label="Cómo se escriben los precios" value={price.format}
            options={[
              { value: "intl", label: `${formatPrice(25, "USD", { format: "intl", decimals: "always" })} · actual` },
              { value: "symbol", label: formatPrice(25, "USD", { format: "symbol", decimals: "always" }) },
              { value: "code", label: formatPrice(25, "USD", { format: "code", decimals: "always" }) },
            ]}
            onChange={(format) => patch("price", { format })} />
          <Choice id="priceDecimals" label="Decimales" value={price.decimals}
            options={[{ value: "always", label: "Siempre con decimales" }, { value: "auto", label: "Sin decimales en precios exactos" }]}
            onChange={(decimals) => patch("price", { decimals })} />
        </div>
        <p className={hintClass}>
          Ejemplo: {formatPrice(25, "USD", price)} y {formatPrice(19.5, "USD", price)}. Los precios siguen en dólares; los bolívares se calculan con la tasa de la pestaña Pagos.
        </p>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Mensajes de WhatsApp</legend>
        <div className="space-y-5 pt-3">
          <Toggle id="whatsappFloating" label="Mostrar el botón flotante de WhatsApp" checked={whatsapp.floating} onChange={(floating) => patch("whatsapp", { floating })} />
          <Field id="whatsappFloatingLabel" label="Texto del botón flotante">
            <Input id="whatsappFloatingLabel" maxLength={24} value={whatsapp.floatingLabel} onChange={(e) => patch("whatsapp", { floatingLabel: e.target.value })} />
          </Field>
          <Field id="whatsappFloatingMessage" label="Mensaje ya escrito al tocar el botón flotante" hint="Opcional. Vacío = el chat se abre sin texto.">
            <Textarea id="whatsappFloatingMessage" rows={2} maxLength={300} value={whatsapp.floatingMessage} onChange={(e) => patch("whatsapp", { floatingMessage: e.target.value })} />
          </Field>
          <Field id="whatsappShippingMessage" label="Mensaje ya escrito al consultar un envío" hint="Opcional. Se usa en el botón de la sección Envíos.">
            <Textarea id="whatsappShippingMessage" rows={2} maxLength={300} value={whatsapp.shippingMessage} onChange={(e) => patch("whatsapp", { shippingMessage: e.target.value })} />
          </Field>
          <Field id="whatsappOrderMessage" label="Mensaje ya escrito al consultar un pedido" hint="Escribe {pedido} donde debe ir el número del pedido.">
            <Textarea id="whatsappOrderMessage" rows={2} maxLength={300} value={whatsapp.orderMessage} onChange={(e) => patch("whatsapp", { orderMessage: e.target.value })} />
          </Field>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Aviso de nuevo pedido por correo</legend>
        <div className="pt-3">
          <Field id="orderNotifySubject" label="Asunto del correo de nuevo pedido" hint="Escribe {pedido} donde debe ir el número. El aviso llega al correo del dueño de la tienda en Lovable.">
            <Input id="orderNotifySubject" maxLength={120} value={orders.notifySubject} onChange={(e) => patch("orders", { notifySubject: e.target.value })} />
          </Field>
        </div>
      </fieldset>
    </>
  );
}

export function WorkshopRuleFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const rules = site.workshopRules;
  const page = site.workshopPage;
  return (
    <>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Página del taller</legend>
        <div className="space-y-5 pt-3">
          <Field id="workshopPageEyebrow" label="Página del taller: texto pequeño">
            <Input id="workshopPageEyebrow" maxLength={80} value={page.eyebrow} onChange={(e) => patch("workshopPage", { eyebrow: e.target.value })} />
          </Field>
          <Field id="workshopPageTitle" label="Página del taller: título" hint="Puedes usar dos líneas.">
            <Textarea id="workshopPageTitle" rows={2} maxLength={80} value={page.title} onChange={(e) => patch("workshopPage", { title: e.target.value })} />
          </Field>
          <Field id="workshopPageIntro" label="Página del taller: descripción">
            <Textarea id="workshopPageIntro" rows={3} maxLength={500} value={page.intro} onChange={(e) => patch("workshopPage", { intro: e.target.value })} />
          </Field>
          <Field id="workshopPageNote" label="Página del taller: aviso bajo la vista previa">
            <Textarea id="workshopPageNote" rows={3} maxLength={500} value={page.previewNote} onChange={(e) => patch("workshopPage", { previewNote: e.target.value })} />
          </Field>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Archivos que suben tus clientes</legend>
        <div className="space-y-4 pt-3">
          <Choice id="workshopMaxMb" label="Tamaño máximo de cada archivo" value={String(rules.maxMb)}
            options={[...new Set([1, 2, 5, 10, rules.maxMb])].filter(Number.isFinite).sort((a, b) => a - b).map((mb) => ({ value: String(mb), label: `${mb} MB` }))}
            onChange={(value) => patch("workshopRules", { maxMb: Number(value) })} />
          <div>
            <p className="text-sm font-medium">Formatos aceptados</p>
            <div className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">
              {DESIGN_FORMATS.map((format) => (
                <Check key={format.type} id={`workshopFormat-${format.label}`} label={`Aceptar ${format.label}`} checked={rules.formats.includes(format.type)}
                  onChange={(checked) => patch("workshopRules", { formats: DESIGN_FORMATS.map((f) => f.type as string).filter((type) => (type === format.type ? checked : rules.formats.includes(type))) })} />
              ))}
            </div>
          </div>
        </div>
      </fieldset>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Tamaño y posición del diseño</legend>
        <p className="pt-3 text-sm text-muted-foreground">Valores en porcentaje de la foto de la prenda. Los diseños ya guardados no cambian.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Amount id="workshopSizeMin" label="Tamaño mínimo del diseño (%)" value={rules.sizeMin} min={5} max={60} onChange={(sizeMin) => patch("workshopRules", { sizeMin })} />
          <Amount id="workshopSizeMax" label="Tamaño máximo del diseño (%)" value={rules.sizeMax} min={10} max={90} onChange={(sizeMax) => patch("workshopRules", { sizeMax })} />
          <Amount id="workshopMargin" label="Distancia mínima al borde (%)" value={rules.margin} min={0} max={40} onChange={(margin) => patch("workshopRules", { margin })} />
          <Amount id="workshopStartSize" label="Tamaño inicial del diseño (%)" value={rules.startSize} min={5} max={90} onChange={(startSize) => patch("workshopRules", { startSize })} />
          <Amount id="workshopStartX" label="Posición horizontal inicial (%)" value={rules.startX} min={0} max={100} onChange={(startX) => patch("workshopRules", { startX })} />
          <Amount id="workshopStartY" label="Posición vertical inicial (%)" value={rules.startY} min={0} max={100} onChange={(startY) => patch("workshopRules", { startY })} />
        </div>
        <p className={hintClass}>Si un valor inicial queda fuera de los límites, al guardar se ajusta al más cercano permitido.</p>
      </fieldset>
    </>
  );
}

const SEO_PAGES: Record<SeoKey, string> = { home: "Inicio", catalog: "Catálogo", workshop: "Taller", how: "Cómo pedir", shipping: "Envíos", about: "Quiénes somos" };

export function SeoFields({ site, onChange }: EditorProps): ReactNode {
  const setPage = (key: SeoKey, change: Partial<(typeof site.seo)[SeoKey]>) =>
    onChange({ ...site, seo: { ...site.seo, [key]: { ...site.seo[key], ...change } } });
  return (
    <fieldset className="space-y-5">
      <legend className={legendClass}>Buscadores y enlaces compartidos</legend>
      <p className="pt-3 text-sm text-muted-foreground">
        El título y la descripción que aparecen en Google y al compartir el enlace de cada página por WhatsApp o redes. Si los dejas
        vacíos se usan los textos automáticos con el nombre de tu marca. Los cambios se ven en la tienda publicada después de publicar.
      </p>
      {SEO_KEYS.map((key) => (
        <div key={key} className="space-y-4 border border-border p-4">
          <p className="text-sm font-semibold">{SEO_PAGES[key]}</p>
          <Field id={`seo-${key}-title`} label={`Título · ${SEO_PAGES[key]}`} hint={`${site.seo[key].title.length} de 70 caracteres.`}>
            <Input id={`seo-${key}-title`} maxLength={70} value={site.seo[key].title} onChange={(e) => setPage(key, { title: e.target.value })} />
          </Field>
          <Field id={`seo-${key}-description`} label={`Descripción · ${SEO_PAGES[key]}`} hint={`${site.seo[key].description.length} de 170 caracteres.`}>
            <Textarea id={`seo-${key}-description`} rows={2} maxLength={170} value={site.seo[key].description} onChange={(e) => setPage(key, { description: e.target.value })} />
          </Field>
        </div>
      ))}
    </fieldset>
  );
}
