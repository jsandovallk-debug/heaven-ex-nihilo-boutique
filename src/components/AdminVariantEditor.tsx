import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { addDraftColor, addDraftSize, draftColors, draftSizes, setDraftStock, type VariantDraft } from "@/lib/admin-variants";
import { colorKey } from "@/lib/product-variants";

const makeKey = () => crypto.randomUUID();

export function AdminVariantEditor({ variants, onChange, onRenameColor }: {
  variants: VariantDraft[];
  onChange: (variants: VariantDraft[]) => void;
  onRenameColor: (previous: string, next: string) => void;
}) {
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [error, setError] = useState("");
  const sizes = draftSizes(variants);
  const colors = draftColors(variants);
  const addSize = () => {
    if (!size.trim()) { setError("Escribe una talla."); return; }
    if (sizes.some((s) => colorKey(s) === colorKey(size))) { setError("Esa talla ya está en la lista."); return; }
    onChange(addDraftSize(variants, size, makeKey)); setSize(""); setError("");
  };
  const addColor = () => {
    if (!color.trim()) { setError("Escribe el nombre del color."); return; }
    if (!sizes.length) { setError("Agrega primero una talla."); return; }
    if (colors.some((v) => colorKey(v.color) === colorKey(color))) { setError("Ese color ya está agregado."); return; }
    onChange(addDraftColor(variants, color, makeKey)); setColor(""); setError("");
  };
  return <fieldset className="mt-12 min-w-0">
    <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Colores, tallas e inventario</legend>
    <p className="mt-3 text-sm text-muted-foreground">Define las tallas una sola vez. En cada color, indica cuántas unidades tienes; usa 0 si no está disponible.</p>
    <div className="mt-5 rounded-lg border p-4">
      <p className="text-sm font-semibold">Tallas de la prenda</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {sizes.map((s) => <span key={colorKey(s)} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
          {s || "Sin nombre"}
          <button type="button" aria-label={`Quitar talla ${s}`} onClick={() => {
            if (!window.confirm(`¿Quitar la talla ${s} de todos los colores? Se eliminarán sus existencias al guardar.`)) return;
            onChange(variants.filter((v) => colorKey(v.size) !== colorKey(s)));
          }}><Trash2 className="size-4" /></button>
        </span>)}
      </div>
      <Label htmlFor="new-size" className="mt-4 block">Nueva talla</Label>
      <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Input id="new-size" value={size} maxLength={30} placeholder="S, M, L, XL, Única…" onChange={(e) => setSize(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSize(); } }} />
        <button type="button" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm" onClick={addSize}><Plus className="size-4" /> Agregar talla</button>
      </div>
    </div>
    <div className="mt-4 space-y-4">
      {colors.map((group) => {
        const name = group.color.trim() || "Sin color";
        const groupVariants = variants.filter((v) => colorKey(v.color) === colorKey(group.color));
        const sample = groupVariants.find((v) => v.colorHex)?.colorHex ?? "";
        return <fieldset key={group.key} className="min-w-0 rounded-lg border p-4" aria-label={`Existencias de ${name}`}>
          <legend className="px-2 text-sm font-semibold">{name}</legend>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
            <div className="min-w-0 space-y-2">
              <Label htmlFor={`color-${group.key}`}>Nombre del color</Label>
              <Input key={group.color} id={`color-${group.key}`} defaultValue={group.color} maxLength={40} placeholder="Sin color"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} onBlur={(e) => {
                const next = e.target.value;
                if (colors.some((v) => v.key !== group.key && colorKey(v.color) === colorKey(next))) { setError("Ese color ya está agregado."); e.currentTarget.value = group.color; return; }
                setError(""); onRenameColor(group.color, next);
              }} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`sample-${group.key}`}>Muestra de color</Label>
              <div className="flex items-center gap-3">
                <Input id={`sample-${group.key}`} type="color" className="h-10 w-16 p-1" value={sample || "#000000"} onChange={(e) => onChange(variants.map((v) => colorKey(v.color) === colorKey(group.color) ? { ...v, colorHex: e.target.value } : v))} />
                {sample && <button type="button" className="text-xs underline" onClick={() => onChange(variants.map((v) => colorKey(v.color) === colorKey(group.color) ? { ...v, colorHex: "" } : v))}>Sin muestra</button>}
              </div>
            </div>
            <button type="button" className="inline-flex min-h-10 items-center gap-2 text-xs underline" aria-label={`Quitar color ${name}`} onClick={() => {
              if (!window.confirm(`¿Quitar ${name} y todas sus tallas? Revisa también sus fotos antes de guardar.`)) return;
              onChange(variants.filter((v) => colorKey(v.color) !== colorKey(group.color)));
            }}><Trash2 className="size-4" /> Quitar color</button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Existencias por talla</p>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {sizes.map((s) => {
              const variant = groupVariants.find((v) => colorKey(v.size) === colorKey(s));
              return <div key={colorKey(s)} className="min-w-0 space-y-2">
                <Label htmlFor={`stock-${group.key}-${colorKey(s)}`}>{s || "Sin nombre"}</Label>
                <Input id={`stock-${group.key}-${colorKey(s)}`} aria-label={`Existencias ${name} · ${s}`} inputMode="numeric" value={variant?.stock ?? "0"} onChange={(e) => onChange(setDraftStock(variants, group.color, s, e.target.value, makeKey))} />
              </div>;
            })}
          </div>
        </fieldset>;
      })}
    </div>
    <Label htmlFor="new-color" className="mt-5 block">Nuevo color</Label>
    <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
      <Input id="new-color" value={color} maxLength={40} placeholder="Negro, Blanco…" onChange={(e) => setColor(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addColor(); } }} />
      <button type="button" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm" onClick={addColor}><Plus className="size-4" /> Agregar color</button>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
  </fieldset>;
}