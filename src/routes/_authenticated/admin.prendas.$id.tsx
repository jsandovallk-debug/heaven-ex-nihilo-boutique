import { useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AdminImage } from "@/components/AdminImage";
import { supabase } from "@/integrations/supabase/client";
import { slugify } from "@/lib/admin-orders";
import { colorKey, productColors, validateVariantOptions } from "@/lib/product-variants";
import { PRODUCT_SELECT, type ProductRow } from "@/lib/catalog";

export const Route = createFileRoute("/_authenticated/admin/prendas/$id")({
  component: AdminProductPage,
});

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface VariantDraft {
  key: string;
  id: string | null;
  size: string;
  color: string;
  colorHex: string;
  stock: string;
}

interface ImageDraft {
  id: string | null;
  path: string;
  color: string;
}

interface Draft {
  title: string;
  description: string;
  category: string;
  price: string;
  isPublished: boolean;
  customizationEnabled: boolean;
  customizationPrice: string;
  customizationBothPrice: string;
  workshopOnly: boolean;
  variants: VariantDraft[];
  images: ImageDraft[];
}

function newKey(): string {
  return Math.random().toString(36).slice(2);
}

function draftFrom(row: ProductRow | null): Draft {
  if (!row) {
    return {
      title: "",
      description: "",
      category: "",
      price: "",
      isPublished: true,
      customizationEnabled: false,
      customizationPrice: "",
      customizationBothPrice: "",
      workshopOnly: false,
      variants: ["S", "M", "L"].map((size) => ({ key: newKey(), id: null, size, color: "", colorHex: "", stock: "0" })),
      images: [],
    };
  }
  return {
    title: row.title,
    description: row.description,
    category: row.category,
    price: String(row.price),
    isPublished: row.is_published,
    customizationEnabled: row.customization_enabled ?? false,
    customizationPrice: row.customization_price == null ? "" : String(row.customization_price),
    customizationBothPrice:
      row.customization_both_price == null ? "" : String(row.customization_both_price),
    workshopOnly: row.workshop_only ?? false,
    variants: [...row.product_variants]
      .sort((a, b) => a.position - b.position)
      .map((v) => ({ key: v.id, id: v.id, size: v.size, color: v.color ?? "", colorHex: v.color_hex ?? "", stock: String(v.stock) })),
    images: [...row.product_images]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ id: i.id, path: i.path, color: i.color ?? "" })),
  };
}

/** Returns a message for the first problem, or null when the garment can be saved. */
function validate(draft: Draft): string | null {
  if (draft.title.trim().length < 2) return "Escribe el nombre de la prenda.";
  const price = Number(draft.price);
  if (draft.price.trim() === "" || !Number.isFinite(price) || price < 0)
    return "Escribe un precio válido.";
  if (
    draft.customizationEnabled &&
    (draft.customizationPrice.trim() === "" ||
      !Number.isFinite(Number(draft.customizationPrice)) ||
      Number(draft.customizationPrice) < 0)
  )
    return "Define el recargo fijo de personalización (puede ser 0).";
  if (
    draft.customizationBothPrice.trim() !== "" &&
    (!Number.isFinite(Number(draft.customizationBothPrice)) ||
      Number(draft.customizationBothPrice) < 0)
  )
    return "Escribe un recargo válido para ambos lados o déjalo vacío.";
  if (draft.workshopOnly && !draft.customizationEnabled)
    return "Una prenda exclusiva del taller debe admitir personalización.";
  if (draft.variants.length === 0) return "Agrega al menos una talla.";
  const optionsError = validateVariantOptions(draft.variants);
  if (optionsError) return optionsError;
  if (draft.images.some((image) => image.color && !draft.variants.some((v) => colorKey(v.color) === colorKey(image.color))))
    return "Una foto tiene un color que ya no existe. Reasigna su color o déjala como foto general.";
  if (draft.variants.some((v) => !/^\d+$/.test(v.stock.trim()))) {
    return "Las existencias deben ser números enteros, desde 0.";
  }
  return null;
}

async function saveProduct(
  productId: string | null,
  original: ProductRow | null,
  draft: Draft,
): Promise<string> {
  const base = {
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category.trim(),
    price: Number(draft.price),
    is_published: draft.isPublished,
    customization_enabled: draft.customizationEnabled,
    customization_price:
      draft.customizationPrice.trim() === "" ? null : Number(draft.customizationPrice),
    customization_both_price:
      draft.customizationBothPrice.trim() === "" ? null : Number(draft.customizationBothPrice),
    workshop_only: draft.workshopOnly,
  };

  let id = productId;
  if (id) {
    const { error } = await supabase.from("products").update(base).eq("id", id);
    if (error) throw error;
  } else {
    const handle = slugify(base.title) || "prenda";
    let created = await supabase
      .from("products")
      .insert({ ...base, handle })
      .select("id")
      .single();
    if (created.error?.code === "23505") {
      created = await supabase
        .from("products")
        .insert({ ...base, handle: `${handle}-${Math.random().toString(36).slice(2, 6)}` })
        .select("id")
        .single();
    }
    if (created.error) throw created.error;
    id = created.data.id;
  }

  const keptVariantIds = new Set(draft.variants.flatMap((v) => (v.id ? [v.id] : [])));
  const removedVariants = (original?.product_variants ?? []).filter(
    (v) => !keptVariantIds.has(v.id),
  );
  if (removedVariants.length > 0) {
    const { error } = await supabase
      .from("product_variants")
      .delete()
      .in(
        "id",
        removedVariants.map((v) => v.id),
      );
    if (error) throw error;
  }
  for (const [position, variant] of draft.variants.entries()) {
    const values = { size: variant.size.trim(), color: variant.color.trim(), color_hex: variant.colorHex.trim(), stock: Number(variant.stock), position };
    const { error } = variant.id
      ? await supabase.from("product_variants").update(values).eq("id", variant.id)
      : await supabase.from("product_variants").insert({ ...values, product_id: id });
    if (error) throw error;
  }

  const keptImageIds = new Set(draft.images.flatMap((i) => (i.id ? [i.id] : [])));
  const removedImages = (original?.product_images ?? []).filter((i) => !keptImageIds.has(i.id));
  if (removedImages.length > 0) {
    const { error } = await supabase
      .from("product_images")
      .delete()
      .in(
        "id",
        removedImages.map((i) => i.id),
      );
    if (error) throw error;
    await supabase.storage.from("product-images").remove(removedImages.map((i) => i.path));
  }
  for (const [position, image] of draft.images.entries()) {
    const { error } = image.id
      ? await supabase
          .from("product_images")
          .update({ position, alt: base.title, color: image.color.trim() })
          .eq("id", image.id)
      : await supabase
          .from("product_images")
          .insert({ product_id: id, path: image.path, alt: base.title, color: image.color.trim(), position });
    if (error) throw error;
  }
  return id;
}

function AdminProductPage() {
  const { id } = Route.useParams();
  const isNew = id === "nueva";

  const product = useQuery({
    queryKey: ["admin", "product", id],
    enabled: !isNew,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (!isNew && product.isPending) {
    return <p className="py-16 text-center text-sm text-muted-foreground">Cargando prenda…</p>;
  }
  if (!isNew && (product.isError || !product.data)) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">No encontramos esta prenda.</p>
        <Link to="/admin/prendas" className="mt-6 inline-block underline underline-offset-4">
          Volver a prendas
        </Link>
      </div>
    );
  }
  const row = isNew ? null : (product.data ?? null);
  // Remount the form whenever the saved data changes so it shows what is stored.
  return <ProductForm key={row ? `${row.id}-${product.dataUpdatedAt}` : "nueva"} row={row} />;
}

function ProductForm({ row }: { row: ProductRow | null }) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(row));
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };

  const save = useMutation({
    mutationFn: () => saveProduct(row?.id ?? null, row, draft),
    onSuccess: async (savedId) => {
      toast.success("Prenda guardada");
      await refresh();
      if (!row) void navigate({ to: "/admin/prendas/$id", params: { id: savedId }, replace: true });
    },
    onError: (error) => {
      const duplicate =
        typeof error === "object" && error !== null && "code" in error && error.code === "23505";
      setFormError(
        duplicate
          ? "Hay combinaciones de color y talla repetidas en esta prenda."
          : "No se pudo guardar la prenda. Intenta de nuevo.",
      );
    },
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (!row) return;
      const { error } = await supabase.from("products").delete().eq("id", row.id);
      if (error) throw error;
      if (row.product_images.length > 0) {
        await supabase.storage.from("product-images").remove(row.product_images.map((i) => i.path));
      }
    },
    onSuccess: async () => {
      toast.success("Prenda eliminada");
      await refresh();
      void navigate({ to: "/admin/prendas", replace: true });
    },
    onError: () => setFormError("No se pudo eliminar la prenda."),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;
    const problem = validate(draft);
    setFormError(problem);
    if (!problem) save.mutate();
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    const added: ImageDraft[] = [];
    for (const file of Array.from(files)) {
      if (!PHOTO_TYPES.includes(file.type) || file.size > MAX_PHOTO_BYTES) {
        toast.error(`${file.name}: usa una foto JPG, PNG o WebP de hasta 5 MB.`);
        continue;
      }
      const extension =
        file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage
        .from("product-images")
        .upload(path, file, { contentType: file.type });
      if (error) toast.error(`No se pudo subir ${file.name}.`);
      else added.push({ id: null, path, color: "" });
    }
    setDraft((d) => ({ ...d, images: [...d.images, ...added] }));
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  };

  const updateVariant = (key: string, patch: Partial<VariantDraft>) =>
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)),
    }));

  const busy = save.isPending || remove.isPending;

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl">
      <Link
        to="/admin/prendas"
        className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
      >
        ← Prendas
      </Link>
      <h1 className="mt-5 font-display text-4xl">{row ? "Editar prenda" : "Nueva prenda"}</h1>

      <div className="mt-10 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="title">Nombre</Label>
          <Input
            id="title"
            value={draft.title}
            maxLength={120}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="price">Precio (US$)</Label>
            <Input
              id="price"
              inputMode="decimal"
              value={draft.price}
              onChange={(e) => setDraft({ ...draft, price: e.target.value.replace(",", ".") })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Categoría</Label>
            <Input
              id="category"
              value={draft.category}
              maxLength={60}
              placeholder="Camisas, Pantalones…"
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Descripción</Label>
          <Textarea
            id="description"
            rows={4}
            maxLength={2000}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          />
        </div>
        <div className="flex items-center gap-3">
          <Switch
            id="published"
            checked={draft.isPublished}
            onCheckedChange={(checked) => setDraft({ ...draft, isPublished: checked })}
          />
          <Label htmlFor="published">Visible en la tienda</Label>
        </div>
      </div>

      <fieldset className="mt-12 rounded-2xl border p-5">
        <legend className="px-2 text-sm font-semibold">Taller de personalización</legend>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={draft.customizationEnabled}
            onChange={(e) => setDraft({ ...draft, customizationEnabled: e.target.checked })}
          />
          Permitir personalización de esta prenda
        </label>
        <label className="mt-4 flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={draft.workshopOnly}
            onChange={(e) =>
              setDraft({
                ...draft,
                workshopOnly: e.target.checked,
                customizationEnabled: e.target.checked ? true : draft.customizationEnabled,
              })
            }
          />
          Prenda base exclusiva del taller (no aparece en el catálogo)
        </label>
        <Label htmlFor="customization-price" className="mt-5 block">
          Recargo por un lado · frente o espalda (US$)
        </Label>
        <Input
          id="customization-price"
          className="mt-2"
          type="number"
          min="0"
          step="0.01"
          value={draft.customizationPrice}
          onChange={(e) => setDraft({ ...draft, customizationPrice: e.target.value })}
        />
        <Label htmlFor="customization-both-price" className="mt-5 block">
          Recargo por ambos lados · frente + espalda (US$)
        </Label>
        <Input
          id="customization-both-price"
          className="mt-2"
          type="number"
          min="0"
          step="0.01"
          value={draft.customizationBothPrice}
          onChange={(e) => setDraft({ ...draft, customizationBothPrice: e.target.value })}
        />
        <p className="mt-3 text-xs text-muted-foreground">
          Es el recargo total por ambos lados, no se suma al de un lado. Déjalo vacío para ofrecer
          solo un lado.
        </p>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          El total es el precio de la prenda más este recargo por cada unidad. Elige color y talla en Variantes. En Fotos, coloca primero el frente y
          luego la espalda para la vista previa del taller.
        </p>
      </fieldset>

      <fieldset className="mt-12">
        <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
          Colores, tallas e inventario
        </legend>
        <ul className="mt-5 space-y-3">
          {draft.variants.map((variant, index) => (
            <li
              key={variant.key}
              className="grid grid-cols-2 items-end gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,0.7fr)_minmax(0,0.7fr)_auto]"
            >
              <div className="space-y-2 min-w-0">
                <Label htmlFor={`color-${variant.key}`}>Color {index + 1} (opcional)</Label>
                <Input id={`color-${variant.key}`} value={variant.color} maxLength={40} placeholder="Negro, Blanco…"
                  onChange={(e) => updateVariant(variant.key, { color: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`swatch-${variant.key}`}>Muestra {index + 1}</Label>
                <Input id={`swatch-${variant.key}`} type="color" className="h-10 w-16 p-1"
                  value={variant.colorHex || "#000000"}
                  onChange={(e) => {
                    const value = e.target.value;
                    setDraft((d) => ({ ...d, variants: d.variants.map((v) =>
                      v.key === variant.key || (variant.color.trim() && colorKey(v.color) === colorKey(variant.color))
                        ? { ...v, colorHex: value } : v) }));
                  }} />
                {variant.colorHex && <button type="button" className="text-xs underline" onClick={() => updateVariant(variant.key, { colorHex: "" })}>Sin muestra</button>}
              </div>
              <div className="space-y-2">
                <Label htmlFor={`size-${variant.key}`}>Talla {index + 1}</Label>
                <Input
                  id={`size-${variant.key}`}
                  value={variant.size}
                  maxLength={30}
                  onChange={(e) => updateVariant(variant.key, { size: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`stock-${variant.key}`}>Existencias</Label>
                <Input
                  id={`stock-${variant.key}`}
                  inputMode="numeric"
                  value={variant.stock}
                  onChange={(e) => updateVariant(variant.key, { stock: e.target.value })}
                />
              </div>
              <button
                type="button"
                aria-label={`Quitar talla ${variant.size || index + 1}`}
                onClick={() =>
                  setDraft({
                    ...draft,
                    variants: draft.variants.filter((v) => v.key !== variant.key),
                  })
                }
                className="inline-flex size-9 items-center justify-center border border-border hover:border-foreground"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            setDraft({
              ...draft,
              variants: [...draft.variants, { key: newKey(), id: null, size: "", color: "", colorHex: "", stock: "0" }],
            })
          }
          className="mt-4 inline-flex items-center gap-2 text-sm underline underline-offset-4"
        >
          <Plus className="size-4" /> Agregar variante
        </button>
      </fieldset>

      <fieldset className="mt-12">
        <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Fotos</legend>
        <p className="mt-3 text-sm text-muted-foreground">
          Asigna cada foto a un color o déjala como general. Para cada color, coloca primero el frente y después la espalda para el taller. JPG, PNG o WebP, hasta 5 MB.
        </p>
        {draft.images.length > 0 && (
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {draft.images.map((image, index) => (
              <li key={image.path}>
                <div className="aspect-[4/5] overflow-hidden bg-secondary">
                  <AdminImage
                    path={image.path}
                    alt={`Foto ${index + 1}`}
                    className="size-full object-cover"
                  />
                </div>
                <Label htmlFor={`photo-color-${index}`} className="mt-3 block text-xs">Color de foto {index + 1}</Label>
                <Select value={image.color || "__general__"}
                  onValueChange={(value) => setDraft((d) => ({ ...d, images: d.images.map((i) => i.path === image.path ? { ...i, color: value === "__general__" ? "" : value } : i) }))}>
                  <SelectTrigger id={`photo-color-${index}`} className="mt-2 w-full"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="__general__">General · todos los colores</SelectItem>
                  {productColors(draft.variants.map((v) => ({ id: v.key, size: v.size, color: v.color, stock: Number(v.stock) })))
                    .filter((v) => v.color?.trim()).map((v) => <SelectItem key={colorKey(v.color)} value={v.color?.trim() || "__general__"}>{v.color?.trim()}</SelectItem>)}
                  {image.color && !draft.variants.some((v) => colorKey(v.color) === colorKey(image.color)) && <SelectItem value={image.color}>{image.color} · color eliminado</SelectItem>}
                  </SelectContent>
                </Select>
                <div className="mt-2 flex justify-between gap-2 text-xs">
                  {index === 0 ? (
                    <span className="text-muted-foreground">Frente · Principal</span>
                  ) : (
                    <button
                      type="button"
                      className="underline underline-offset-4"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          images: [image, ...draft.images.filter((i) => i.path !== image.path)],
                        })
                      }
                    >
                      Hacer principal
                    </button>
                  )}
                  <button
                    type="button"
                    className="underline underline-offset-4"
                    aria-label={`Quitar foto ${index + 1}`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        images: draft.images.filter((i) => i.path !== image.path),
                      })
                    }
                  >
                    Quitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 space-y-2">
          <Label htmlFor="photos">Subir fotos</Label>
          <Input
            id="photos"
            ref={fileInput}
            type="file"
            multiple
            accept={PHOTO_TYPES.join(",")}
            disabled={uploading}
            onChange={(e) => void handleFiles(e.target.files)}
          />
          {uploading && <p className="text-xs text-muted-foreground">Subiendo fotos…</p>}
        </div>
      </fieldset>

      {formError && (
        <p role="alert" className="mt-8 text-sm text-destructive">
          {formError}
        </p>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy || uploading}
          className="inline-flex h-12 min-w-44 items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.2em] text-primary-foreground hover:bg-primary/85 disabled:opacity-50"
        >
          {save.isPending ? <Loader2 className="size-4 animate-spin" /> : "Guardar prenda"}
        </button>
        {row && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`¿Eliminar "${row.title}"? No se puede deshacer.`))
                remove.mutate();
            }}
            className="text-sm text-destructive underline underline-offset-4 disabled:opacity-50"
          >
            Eliminar prenda
          </button>
        )}
      </div>
    </form>
  );
}
