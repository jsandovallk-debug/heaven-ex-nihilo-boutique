import { useState, type ReactNode } from "react";
import { ArrowUp, ArrowDown, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import logo from "@/assets/heaven-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { AdminImage } from "@/components/AdminImage";
import { LEGAL_KEYS, MAX_LEGAL_BODY, MAX_MESSAGES, MAX_SLIDES, MAX_STEPS, SLIDE_SECONDS, pickHeroPhotos, type HeroPhotoRef, type SiteContent } from "@/lib/site-content";
import { LegalDocumentDialog } from "@/components/LegalDocumentDialog";
import type { Product } from "@/lib/catalog";
import { Checkbox } from "@/components/ui/checkbox";

export interface EditorProps {
  site: SiteContent;
  onChange: (site: SiteContent) => void;
}

export const legendClass = "text-xs uppercase tracking-[0.25em] text-muted-foreground";
export const hintClass = "text-xs text-muted-foreground";
export const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center border border-border hover:border-foreground";
export const addButton = "inline-flex items-center gap-2 text-sm underline underline-offset-4";

export function usePatch({ site, onChange }: EditorProps) {
  return <K extends keyof SiteContent>(key: K, change: Partial<SiteContent[K]>) =>
    onChange({ ...site, [key]: { ...site[key], ...change } });
}

export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className={hintClass}>{hint}</p>}
    </div>
  );
}

export function Toggle({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border border-border p-4">
      <Label htmlFor={id}>{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export function HeroFields({
  site,
  onChange,
  products,
  autoStats,
}: EditorProps & { products: Product[]; autoStats: [string, string] }) {
  const patch = usePatch({ site, onChange });
  const { hero, catalog } = site;
  const setStat = (index: number, change: Partial<SiteContent["hero"]["stats"][number]>) => {
    const stats = hero.stats.map((stat, i) =>
      i === index ? { ...stat, ...change } : stat,
    ) as SiteContent["hero"]["stats"];
    patch("hero", { stats });
  };
  return (
    <>
      <HeroLogoFields site={site} onChange={onChange} />
      <fieldset className="space-y-5">
        <legend className={legendClass}>Titular y botones</legend>
        <div className="pt-3">
          <Field
            id="heroHeadline"
            label="Titular de la portada"
            hint="Cada línea que escribas aparece en una línea aparte."
          >
            <Textarea
              id="heroHeadline"
              rows={2}
              maxLength={80}
              value={hero.headline}
              onChange={(e) => patch("hero", { headline: e.target.value })}
            />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="heroPrimary" label="Botón principal · lleva al catálogo">
            <Input
              id="heroPrimary"
              maxLength={40}
              value={hero.primaryLabel}
              onChange={(e) => patch("hero", { primaryLabel: e.target.value })}
            />
          </Field>
          <Field id="heroSecondary" label="Segundo botón · lleva al taller">
            <Input
              id="heroSecondary"
              maxLength={40}
              value={hero.secondaryLabel}
              onChange={(e) => patch("hero", { secondaryLabel: e.target.value })}
            />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className={legendClass}>Datos cortos bajo los botones</legend>
        <ul className="space-y-3 pt-3">
          {hero.stats.map((stat, index) => {
            const auto = index === 0 ? undefined : autoStats[index - 1];
            return (
              <li key={index} className="grid gap-3 sm:grid-cols-2">
                <Input
                  aria-label={`Dato ${index + 1}: texto destacado`}
                  maxLength={24}
                  placeholder={auto ? `Automático: ${auto}` : "Texto destacado"}
                  value={stat.value}
                  onChange={(e) => setStat(index, { value: e.target.value })}
                />
                <Input
                  aria-label={`Dato ${index + 1}: texto pequeño`}
                  maxLength={30}
                  placeholder="Texto pequeño"
                  value={stat.label}
                  onChange={(e) => setStat(index, { label: e.target.value })}
                />
              </li>
            );
          })}
        </ul>
        <p className={hintClass}>
          Si dejas vacío el texto destacado del segundo o del tercero, se muestran solos tu agencia
          de envío y la cantidad de métodos de pago activos.
        </p>
      </fieldset>

      <HeroSlidesFields site={site} onChange={onChange} products={products} />

      <fieldset className="space-y-5">
        <legend className={legendClass}>Catálogo</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="catalogTitle" label="Título del catálogo">
            <Input
              id="catalogTitle"
              maxLength={40}
              value={catalog.title}
              onChange={(e) => patch("catalog", { title: e.target.value })}
            />
          </Field>
          <Field id="catalogEyebrow" label="Texto pequeño sobre el catálogo">
            <Input
              id="catalogEyebrow"
              maxLength={80}
              value={catalog.eyebrow}
              onChange={(e) => patch("catalog", { eyebrow: e.target.value })}
            />
          </Field>
        </div>
      </fieldset>
    </>
  );
}

function HeroSlidesFields({
  site,
  onChange,
  products,
}: EditorProps & { products: Product[] }) {
  const patch = usePatch({ site, onChange });
  const { slideSeconds } = site.hero;
  const selected = site.hero.photos ?? pickHeroPhotos(products, site.hero).map(({ product, image }) => ({ productId: product.id, path: image.path }));
  const full = selected.length >= MAX_SLIDES;
  const setPhotos = (photos: HeroPhotoRef[]) => patch("hero", { photos, slides: [], featuredProductId: null });
  const move = (index: number, direction: number) => {
    const next = [...selected];
    const target = index + direction;
    const ref = next[index];
    if (!ref || target < 0 || target >= next.length) return;
    next.splice(index, 1);
    next.splice(target, 0, ref);
    setPhotos(next);
  };
  return (
    <fieldset className="space-y-5">
      <legend className={legendClass}>Fotos de la portada</legend>
      <p className={`${hintClass} pt-3`}>
        Elige hasta {MAX_SLIDES} fotos, incluso el frente y la espalda de una misma prenda.
        Una foto queda fija; varias cambian solas. Sin selección, se muestra la primera foto disponible del catálogo.
      </p>
      <p role="status" className="text-sm">{selected.length} de {MAX_SLIDES} fotos elegidas</p>
      {selected.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Orden de las fotos elegidas</h3>
          <ol className="space-y-2">
            {selected.map((ref, index) => {
              const product = products.find((p) => p.id === ref.productId);
              const image = product?.images.find((i) => i.path === ref.path);
              return (
                <li key={`${ref.productId}:${ref.path}`} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3 border border-border p-3 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto]">
                  <div className="aspect-[4/5] overflow-hidden bg-secondary">{image && <AdminImage path={image.path} alt={`Foto elegida ${index + 1}`} className="size-full object-contain" />}</div>
                  <div className="min-w-0 text-sm"><p className="font-semibold">Foto {index + 1}</p><p className="truncate">{image ? `${product?.title} · ${image.alt || "Foto de prenda"}` : "Foto ya no disponible"}</p></div>
                  <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
                    <button type="button" className={iconButton} aria-label={`Subir foto ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp className="size-4" /></button>
                    <button type="button" className={iconButton} aria-label={`Bajar foto ${index + 1}`} disabled={index === selected.length - 1} onClick={() => move(index, 1)}><ArrowDown className="size-4" /></button>
                    <button type="button" className={iconButton} aria-label={`Quitar foto ${index + 1}`} onClick={() => setPhotos(selected.filter((_, i) => i !== index))}><Trash2 className="size-4" /></button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <div className="space-y-5">
        {products.map((product) => (
          <div key={product.id} className="space-y-3">
            <h3 className="text-sm font-semibold">{product.title}</h3>
            {product.images.length === 0 && <p className={hintClass}>Esta prenda aún no tiene fotos.</p>}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {product.images.map((image, index) => {
                const position = selected.findIndex((ref) => ref.productId === product.id && ref.path === image.path);
                const checked = position >= 0;
                const label = `${product.title} · ${image.alt || `Foto ${index + 1}`}${image.color ? ` · ${image.color}` : ""}`;
                return (
                  <li key={image.path}>
                    <label className={`block overflow-hidden border ${checked ? "border-foreground" : "border-border"}`}>
                      <div className="aspect-[4/5] bg-secondary"><AdminImage path={image.path} alt={label} className="size-full object-contain" /></div>
                      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 p-3 text-xs">
                        <Checkbox aria-label={`Elegir ${label}`} checked={checked} disabled={!checked && full} onCheckedChange={(next) => setPhotos(next === true ? [...selected, { productId: product.id, path: image.path }].slice(0, MAX_SLIDES) : selected.filter((ref) => !(ref.productId === product.id && ref.path === image.path)))} />
                        <span>{image.alt || `Foto ${index + 1}`}{image.color && ` · ${image.color}`}{checked && <span className="mt-1 block font-semibold">Foto {position + 1}</span>}</span>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {products.length === 0 && <p className={hintClass}>Aún no hay prendas visibles para elegir.</p>}
      {full && <p className={hintClass}>Llegaste a las {MAX_SLIDES} fotos. Quita una para elegir otra.</p>}
      {selected.length > 1 && <Field id="heroSlideSeconds" label="Cambiar de foto cada">
        <Select value={String(slideSeconds)} onValueChange={(value) => patch("hero", { slideSeconds: Number(value) })}>
          <SelectTrigger id="heroSlideSeconds" className="max-w-xs"><SelectValue /></SelectTrigger>
          <SelectContent>{[...new Set([...SLIDE_SECONDS, slideSeconds])].sort((a, b) => a - b).map((seconds) => <SelectItem key={seconds} value={String(seconds)}>{seconds} segundos</SelectItem>)}</SelectContent>
        </Select>
      </Field>}
    </fieldset>
  );
}

const LOGO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

function HeroLogoFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const [uploading, setUploading] = useState(false);
  const custom = site.hero.logo ?? site.appearance.logo;
  const upload = async (file: File) => {
    const extension = LOGO_TYPES[file.type];
    if (!extension) {
      toast.error("Sube el logo en PNG, JPG o WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("El logo no puede pesar más de 2 MB.");
      return;
    }
    setUploading(true);
    try {
      const bitmap = await createImageBitmap(file);
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      const path = `brand/collection-${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
      if (error) throw error;
      patch("hero", { logo: { path, ...size } });
      toast.success("Logo de portada cargado. Guarda los ajustes para publicarlo.");
    } catch {
      toast.error("No se pudo subir el logo. Intenta de nuevo.");
    } finally {
      setUploading(false);
    }
  };
  return (
    <fieldset className="space-y-5">
      <legend className={legendClass}>Logo de la colección · solo en portada</legend>
      <p className={`${hintClass} pt-3`}>Cambia el logo grande por el de tu colección sin modificar el de la barra superior ni el pie de página. Los cambios se publican al guardar los ajustes.</p>
      <Toggle id="heroLogoEnabled" label="Mostrar el logo en la portada" checked={site.hero.logoEnabled} onChange={(logoEnabled) => patch("hero", { logoEnabled })} />
      <div className="grid gap-5 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:items-center">
        <div className="grid h-28 place-items-center border border-border p-4">
          {custom ? <AdminImage path={custom.path} alt="Vista previa del logo de portada" className="max-h-full max-w-full object-contain" /> : <img src={logo.url} width={526} height={166} alt="Vista previa del logo de portada" className="max-h-full max-w-full object-contain" />}
        </div>
        <div className="space-y-3">
          <Label htmlFor="heroLogoFile">Subir logo de colección</Label>
          <Input id="heroLogoFile" type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }} />
          <p className={hintClass}>PNG, JPG o WebP de hasta 2 MB. Recomendado: fondo transparente.</p>
          {uploading && <p role="status" className="inline-flex items-center gap-2 text-sm"><Loader2 className="size-4 animate-spin" /> Subiendo logo de portada…</p>}
          {site.hero.logo && <button type="button" disabled={uploading} className={addButton} onClick={() => patch("hero", { logo: null })}>Usar el logo principal</button>}
          {!site.hero.logo && <p className={hintClass}>La portada está usando el logo principal de la marca.</p>}
        </div>
      </div>
      <Field id="heroLogoSize" label="Tamaño del logo de portada">
        <Select value={site.hero.logoSize} onValueChange={(value) => patch("hero", { logoSize: value === "small" || value === "large" ? value : "medium" })}>
          <SelectTrigger id="heroLogoSize" className="max-w-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="small">Pequeño</SelectItem>
            <SelectItem value="medium">Mediano · tamaño actual</SelectItem>
            <SelectItem value="large">Grande</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      {!site.hero.logoEnabled && <p className={hintClass}>El logo no se mostrará en la portada; los demás logos de la tienda seguirán visibles.</p>}
    </fieldset>
  );
}

export function AppearanceFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const { announcement, appearance } = site;
  const [uploading, setUploading] = useState(false);

  const uploadLogo = async (file: File) => {
    const extension = LOGO_TYPES[file.type];
    if (!extension) {
      toast.error("Sube el logo en PNG, JPG o WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("El logo no puede pesar más de 2 MB.");
      return;
    }
    setUploading(true);
    try {
      const bitmap = await createImageBitmap(file);
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      const path = `brand/logo-${Date.now()}.${extension}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(path, file, { contentType: file.type });
      if (error) throw error;
      patch("appearance", { logo: { path, ...size } });
      toast.success("Logo cargado. Guarda los ajustes para publicarlo.");
    } catch {
      toast.error("No se pudo subir el logo. Intenta de nuevo.");
    } finally {
      setUploading(false);
    }
  };

  const setMessage = (index: number, value: string) =>
    patch("announcement", {
      messages: announcement.messages.map((m, i) => (i === index ? value : m)),
    });

  return (
    <>
      <fieldset className="space-y-4">
        <legend className={legendClass}>Logo</legend>
        <div className="grid gap-5 pt-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:items-center">
          <div className="grid h-28 place-items-center border border-border p-4">
            {appearance.logo ? (
              <AdminImage
                path={appearance.logo.path}
                alt="Logo actual de la tienda"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <img
                src={logo.url}
                alt="Logo actual de la tienda"
                className="max-h-full max-w-full object-contain"
              />
            )}
          </div>
          <div className="space-y-3">
            <Label htmlFor="logoFile">Subir un logo nuevo</Label>
            <Input
              id="logoFile"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void uploadLogo(file);
              }}
            />
            <p className={hintClass}>
              PNG, JPG o WebP de hasta 2 MB. Se ve mejor con fondo transparente y en color negro.
            </p>
            {uploading && (
              <p className="inline-flex items-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" /> Subiendo logo…
              </p>
            )}
            {appearance.logo && !uploading && (
              <button
                type="button"
                className={addButton}
                onClick={() => patch("appearance", { logo: null })}
              >
                Volver al logo original
              </button>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className={legendClass}>Apariencia</legend>
        <div className="grid gap-5 pt-3 sm:grid-cols-2">
          <Field id="corners" label="Esquinas de botones y tarjetas">
            <Select
              value={appearance.corners}
              onValueChange={(value) =>
                patch("appearance", { corners: value === "square" ? "square" : "rounded" })
              }
            >
              <SelectTrigger id="corners">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="rounded">Redondeadas</SelectItem>
                <SelectItem value="square">Rectas</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field id="barStyle" label="Color de la franja superior">
            <Select
              value={appearance.barStyle}
              onValueChange={(value) =>
                patch("appearance", { barStyle: value === "light" ? "light" : "dark" })
              }
            >
              <SelectTrigger id="barStyle">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dark">Negra con letras blancas</SelectItem>
                <SelectItem value="light">Blanca con letras negras</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className={legendClass}>Franja superior animada</legend>
        <div className="pt-3">
          <Toggle
            id="announcementEnabled"
            label="Mostrar la franja superior"
            checked={announcement.enabled}
            onChange={(enabled) => patch("announcement", { enabled })}
          />
        </div>
        <ul className="space-y-3">
          {announcement.messages.map((message, index) => (
            <li key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <Input
                aria-label={`Mensaje ${index + 1} de la franja`}
                maxLength={80}
                value={message}
                onChange={(e) => setMessage(index, e.target.value)}
              />
              <button
                type="button"
                aria-label={`Quitar mensaje ${index + 1} de la franja`}
                className={iconButton}
                onClick={() =>
                  patch("announcement", {
                    messages: announcement.messages.filter((_, i) => i !== index),
                  })
                }
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        {announcement.messages.length < MAX_MESSAGES && (
          <button
            type="button"
            className={addButton}
            onClick={() => patch("announcement", { messages: [...announcement.messages, ""] })}
          >
            <Plus className="size-4" /> Agregar mensaje
          </button>
        )}
        <p className={hintClass}>El nombre de la marca aparece siempre entre los mensajes.</p>
      </fieldset>
    </>
  );
}

export function SectionFields({ site, onChange }: EditorProps) {
  const patch = usePatch({ site, onChange });
  const { workshop, howToOrder, shipping } = site;
  const setHowStep = (index: number, change: Partial<{ title: string; text: string }>) =>
    patch("howToOrder", {
      steps: howToOrder.steps.map((step, i) => (i === index ? { ...step, ...change } : step)),
    });
  return (
    <>
      <fieldset className="space-y-5">
        <legend className={legendClass}>Taller en la portada</legend>
        <div className="pt-3">
          <Toggle
            id="workshopEnabled"
            label="Mostrar la sección del Taller en la portada"
            checked={workshop.enabled}
            onChange={(enabled) => patch("workshop", { enabled })}
          />
        </div>
        <Field id="workshopEyebrow" label="Taller: texto pequeño">
          <Input
            id="workshopEyebrow"
            maxLength={80}
            value={workshop.eyebrow}
            onChange={(e) => patch("workshop", { eyebrow: e.target.value })}
          />
        </Field>
        <Field id="workshopTitle" label="Taller: título">
          <Textarea
            id="workshopTitle"
            rows={2}
            maxLength={80}
            value={workshop.title}
            onChange={(e) => patch("workshop", { title: e.target.value })}
          />
        </Field>
        <Field id="workshopText" label="Taller: descripción">
          <Textarea
            id="workshopText"
            rows={3}
            maxLength={500}
            value={workshop.text}
            onChange={(e) => patch("workshop", { text: e.target.value })}
          />
        </Field>
        <Field id="workshopButton" label="Taller: texto del botón">
          <Input
            id="workshopButton"
            className="max-w-xs"
            maxLength={40}
            value={workshop.buttonLabel}
            onChange={(e) => patch("workshop", { buttonLabel: e.target.value })}
          />
        </Field>
        <ul className="space-y-3">
          {workshop.steps.map((step, index) => (
            <li key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <Input
                aria-label={`Taller: paso ${index + 1}`}
                maxLength={120}
                value={step}
                onChange={(e) =>
                  patch("workshop", {
                    steps: workshop.steps.map((s, i) => (i === index ? e.target.value : s)),
                  })
                }
              />
              <button
                type="button"
                aria-label={`Quitar paso ${index + 1} del Taller`}
                className={iconButton}
                onClick={() =>
                  patch("workshop", { steps: workshop.steps.filter((_, i) => i !== index) })
                }
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        {workshop.steps.length < MAX_STEPS && (
          <button
            type="button"
            className={addButton}
            onClick={() => patch("workshop", { steps: [...workshop.steps, ""] })}
          >
            <Plus className="size-4" /> Agregar paso al Taller
          </button>
        )}
      </fieldset>

      <fieldset className="space-y-5">
        <legend className={legendClass}>Cómo pedir</legend>
        <div className="pt-3">
          <Toggle
            id="howEnabled"
            label="Mostrar Cómo pedir en la portada"
            checked={howToOrder.enabled}
            onChange={(enabled) => patch("howToOrder", { enabled })}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="howTitle" label="Cómo pedir: título">
            <Input
              id="howTitle"
              maxLength={40}
              value={howToOrder.title}
              onChange={(e) => patch("howToOrder", { title: e.target.value })}
            />
          </Field>
          <Field id="howEyebrow" label="Cómo pedir: texto pequeño">
            <Input
              id="howEyebrow"
              maxLength={80}
              value={howToOrder.eyebrow}
              onChange={(e) => patch("howToOrder", { eyebrow: e.target.value })}
            />
          </Field>
        </div>
        <ul className="space-y-4">
          {howToOrder.steps.map((step, index) => (
            <li key={index} className="space-y-3 border border-border p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <Input
                  aria-label={`Cómo pedir: título del paso ${index + 1}`}
                  placeholder="Título del paso"
                  maxLength={60}
                  value={step.title}
                  onChange={(e) => setHowStep(index, { title: e.target.value })}
                />
                <button
                  type="button"
                  aria-label={`Quitar paso ${index + 1} de Cómo pedir`}
                  className={iconButton}
                  onClick={() =>
                    patch("howToOrder", { steps: howToOrder.steps.filter((_, i) => i !== index) })
                  }
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
              <Textarea
                aria-label={`Cómo pedir: texto del paso ${index + 1}`}
                placeholder="Explicación del paso"
                rows={3}
                maxLength={400}
                value={step.text}
                onChange={(e) => setHowStep(index, { text: e.target.value })}
              />
            </li>
          ))}
        </ul>
        {howToOrder.steps.length < MAX_STEPS && (
          <button
            type="button"
            className={addButton}
            onClick={() =>
              patch("howToOrder", { steps: [...howToOrder.steps, { title: "", text: "" }] })
            }
          >
            <Plus className="size-4" /> Agregar paso a Cómo pedir
          </button>
        )}
        <Field id="howButton" label="Cómo pedir: texto del botón">
          <Input
            id="howButton"
            className="max-w-xs"
            maxLength={40}
            value={howToOrder.buttonLabel}
            onChange={(e) => patch("howToOrder", { buttonLabel: e.target.value })}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className={legendClass}>Envíos</legend>
        <div className="pt-3">
          <Toggle
            id="shippingEnabled"
            label="Mostrar Envíos en la portada"
            checked={shipping.enabled}
            onChange={(enabled) => patch("shipping", { enabled })}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="shippingTitle" label="Envíos: título">
            <Input
              id="shippingTitle"
              maxLength={40}
              value={shipping.title}
              onChange={(e) => patch("shipping", { title: e.target.value })}
            />
          </Field>
          <Field id="shippingEyebrow" label="Envíos: texto pequeño">
            <Input
              id="shippingEyebrow"
              maxLength={80}
              value={shipping.eyebrow}
              onChange={(e) => patch("shipping", { eyebrow: e.target.value })}
            />
          </Field>
        </div>
        <Field id="shippingAdviceTitle" label="Envíos: título del aviso">
          <Input
            id="shippingAdviceTitle"
            maxLength={60}
            value={shipping.adviceTitle}
            onChange={(e) => patch("shipping", { adviceTitle: e.target.value })}
          />
        </Field>
        <Field id="shippingAdviceText" label="Envíos: texto del aviso">
          <Textarea
            id="shippingAdviceText"
            rows={3}
            maxLength={500}
            value={shipping.adviceText}
            onChange={(e) => patch("shipping", { adviceText: e.target.value })}
          />
        </Field>
        <Field id="shippingButton" label="Envíos: texto del botón de WhatsApp">
          <Input
            id="shippingButton"
            className="max-w-xs"
            maxLength={40}
            value={shipping.buttonLabel}
            onChange={(e) => patch("shipping", { buttonLabel: e.target.value })}
          />
        </Field>
        <p className={hintClass}>
          La agencia y las condiciones de envío se editan en la pestaña General. Las pestañas Cómo
          pedir y Envíos del menú siguen disponibles aunque ocultes la sección en la portada.
        </p>
      </fieldset>
    </>
  );
}

export function FooterFields({ site, onChange, brandName }: EditorProps & { brandName: string }) {
  const patch = usePatch({ site, onChange });
  const { footer } = site;
  return (
    <fieldset className="space-y-5">
      <legend className={legendClass}>Redes y pie de página</legend>
      <div className="pt-3">
        <Field
          id="footerInstagram"
          label="Instagram"
          hint="Pega el enlace completo de tu perfil. Vacío = no se muestra."
        >
          <Input
            id="footerInstagram"
            inputMode="url"
            placeholder="https://www.instagram.com/tu_marca"
            value={footer.instagram}
            onChange={(e) => patch("footer", { instagram: e.target.value })}
          />
        </Field>
      </div>
      <Field id="footerTiktok" label="TikTok">
        <Input
          id="footerTiktok"
          inputMode="url"
          placeholder="https://www.tiktok.com/@tu_marca"
          value={footer.tiktok}
          onChange={(e) => patch("footer", { tiktok: e.target.value })}
        />
      </Field>
      <Field id="footerFacebook" label="Facebook">
        <Input
          id="footerFacebook"
          inputMode="url"
          placeholder="https://www.facebook.com/tu_marca"
          value={footer.facebook}
          onChange={(e) => patch("footer", { facebook: e.target.value })}
        />
      </Field>
      <Field
        id="footerText"
        label="Texto final del pie"
        hint="Aparece junto al nombre de la marca."
      >
        <Input
          id="footerText"
          maxLength={120}
          value={footer.text}
          onChange={(e) => patch("footer", { text: e.target.value })}
        />
      </Field>
      <Field
        id="footerCopyright"
        label="Aviso de copyright"
        hint={`Vacío = se muestra automáticamente con el año actual y el nombre de tu marca: © ${new Date().getFullYear()} Tu marca. Todos los derechos reservados.`}
      >
        <Input
          id="footerCopyright"
          maxLength={160}
          placeholder={`© ${new Date().getFullYear()} Heaven Ex Nihilo. Todos los derechos reservados.`}
          value={footer.copyright}
          onChange={(e) => patch("footer", { copyright: e.target.value })}
        />
      </Field>
      <p className="border-t border-border pt-6 text-sm text-muted-foreground">Documentos legales: estos textos iniciales son una base para revisar, no asesoría legal. Completa los datos del titular y tus condiciones reales antes de publicarlos. Escribe {"{marca}"} donde quieras insertar el nombre actual de tu tienda.</p>
      {LEGAL_KEYS.map((key) => (
        <LegalDocumentFields key={key} documentKey={key} site={site} onChange={onChange} brandName={brandName} />
      ))}
    </fieldset>
  );
}

function LegalDocumentFields({ documentKey, site, onChange, brandName }: EditorProps & { documentKey: (typeof LEGAL_KEYS)[number]; brandName: string }) {
  const [preview, setPreview] = useState(false);
  const document = site.legal[documentKey];
  const patch = (change: Partial<typeof document>) => onChange({ ...site, legal: { ...site.legal, [documentKey]: { ...document, ...change } } });
  return (
    <fieldset className="min-w-0 space-y-4 rounded-lg border border-border p-4 sm:p-5">
      <legend className="px-2 text-sm font-semibold">{document.title}</legend>
      <Toggle id={`legal-${documentKey}-enabled`} label={`Mostrar ${document.label} en el pie`} checked={document.enabled} onChange={(enabled) => patch({ enabled })} />
      <Field id={`legal-${documentKey}-label`} label={`Texto del enlace · ${document.label}`}>
        <Input id={`legal-${documentKey}-label`} maxLength={50} value={document.label} onChange={(e) => patch({ label: e.target.value })} />
      </Field>
      <Field id={`legal-${documentKey}-title`} label={`Título · ${document.label}`}>
        <Input id={`legal-${documentKey}-title`} maxLength={100} value={document.title} onChange={(e) => patch({ title: e.target.value })} />
      </Field>
      <Field id={`legal-${documentKey}-date`} label={`Fecha de vigencia · ${document.label}`} hint="Opcional. Si la dejas vacía, no aparece una fecha.">
        <Input id={`legal-${documentKey}-date`} type="date" value={document.effectiveDate} onChange={(e) => patch({ effectiveDate: e.target.value })} />
      </Field>
      <Field id={`legal-${documentKey}-body`} label={`Contenido · ${document.label}`} hint="Se conservan los saltos de línea. Vacío = el enlace no aparece. Guarda los ajustes para aplicar los cambios.">
        <Textarea id={`legal-${documentKey}-body`} rows={12} maxLength={MAX_LEGAL_BODY} value={document.body} onChange={(e) => patch({ body: e.target.value })} />
      </Field>
      <button type="button" className={addButton} onClick={() => setPreview(true)}>Previsualizar {document.label}</button>
      <LegalDocumentDialog document={document} brandName={brandName} open={preview} onOpenChange={setPreview} />
    </fieldset>
  );
}
