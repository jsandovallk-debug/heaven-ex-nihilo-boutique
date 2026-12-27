import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { workshopProductsOptions } from "@/lib/catalog-queries";
import { imageUrl } from "@/lib/catalog";
import {
  DESIGN_TYPES,
  personalizedPrice,
  validateDesign,
  emptyWorkshopDrafts,
  updateWorkshopSide,
  type SideDraft,
} from "@/lib/workshop";
import { saveWorkshopDesign } from "@/lib/workshop.functions";
import { useCartStore } from "@/stores/cartStore";
import { useSettings } from "@/hooks/useSettings";
import { formatBs, formatPrice, toBolivares } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/taller")({
  validateSearch: (s: Record<string, unknown>): { prenda?: string } =>
    typeof s["prenda"] === "string" ? { prenda: s["prenda"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(workshopProductsOptions),
  head: () => ({
    meta: [
      { title: "Taller de personalización — Heaven Ex Nihilo" },
      {
        name: "description",
        content: "Elige tu prenda, sube tu diseño y crea tu pieza con una vista previa simple.",
      },
      { property: "og:title", content: "Taller de personalización — Heaven Ex Nihilo" },
      {
        property: "og:description",
        content: "Tu diseño. Nuestra prenda. Personaliza tu próxima pieza.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => (
    <p role="alert" className="p-10">
      No pudimos cargar el taller. Recarga para intentar de nuevo.
    </p>
  ),
  notFoundComponent: () => <p className="p-10">No encontramos esta página.</p>,
  component: Workshop,
});
function Workshop() {
  const { data: products } = useSuspenseQuery(workshopProductsOptions);
  const { prenda } = Route.useSearch();
  const navigate = Route.useNavigate();
  const product = products.find((p) => p.id === prenda);
  const [variantId, setVariantId] = useState("");
  const variant = product?.variants.find((v) => v.id === variantId);
  const [side, setSide] = useState<"front" | "back">("front");
  const [drafts, setDrafts] = useState(emptyWorkshopDrafts);
  const { x, y, width, notes, file } = drafts[side];
  const updateSide = (patch: Partial<SideDraft>) => {
    setDrafts((current) => updateWorkshopSide(current, side, patch));
    setSaved(false);
  };
  const setX = (x: number) => updateSide({ x });
  const setY = (y: number) => updateSide({ y });
  const setWidth = (width: number) => updateSide({ width });
  const setNotes = (notes: string) => updateSide({ notes });
  const setFile = (file: File | null) => updateSide({ file });
  const [previewImage, setPreviewImage] = useState<{ file: File; url: string } | null>(null);
  const preview = previewImage?.file === file ? previewImage.url : "";
  const [saved, setSaved] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const hydrated = useHydrated();
  const settings = useSettings();
  const save = useServerFn(saveWorkshopDesign);
  const client = useQueryClient();
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreviewImage(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewImage({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: (result) => {
      const savedProduct = products.find((p) => p.id === result.productId);
      const savedVariant = savedProduct?.variants.find((v) => v.id === result.variantId);
      if (!savedProduct || !savedVariant) return;
      const added = addItem({
        variantId: savedVariant.id,
        handle: savedProduct.handle,
        title: savedProduct.title,
        size: savedVariant.size,
        price: personalizedPrice(result.basePrice, result.surcharge),
        image: savedProduct.images[0] ? imageUrl(savedProduct.images[0].path) : null,
        maxQuantity: savedVariant.stock,
        designId: result.id,
        designName: result.fileName,
        designSide: result.side,
        designNotes: result.notes,
      });
      if (added) {
        setSaved(true);
        toast.success("Prenda personalizada añadida al carrito");
      } else toast.error("No quedan más unidades de esta talla para tu carrito.");
      void client.invalidateQueries({ queryKey: ["customer"] });
    },
    onError: (error) => toast.error(error.message),
  });
  const hasDesign = !!(drafts.front.file || drafts.back.file);
  const both = !!(drafts.front.file && drafts.back.file);
  const surcharge = both ? product?.customizationBothPrice : product?.customizationPrice;
  const total = product && surcharge != null ? personalizedPrice(product.price, surcharge) : null;
  const photo = product?.images[side === "back" ? 1 : 0];
  const choose = (id: string) => {
    setVariantId("");
    setSaved(false);
    setDrafts(emptyWorkshopDrafts());
    setSide("front");
    void navigate({ to: "/taller", search: { prenda: id } });
  };
  const submit = async () => {
    if (!product || !variant || !hasDesign || total == null || saved) return;
    if (
      items.filter((i) => i.variantId === variant.id).reduce((sum, i) => sum + i.quantity, 0) >=
      variant.stock
    ) {
      toast.error("Ya tienes todas las unidades de esta talla en tu carrito.");
      return;
    }
    const session = await supabase.auth.getSession();
    if (!session.data.session) {
      toast.info("Inicia sesión para guardar tu diseño privado y añadirlo al pedido.");
      return;
    }
    const data = new FormData();
    const primarySide = drafts.front.file ? "front" : "back";
    const primary = drafts[primarySide];
    if (!primary.file) return;
    data.set("file", primary.file);
    data.set("variantId", variant.id);
    data.set("side", primarySide);
    data.set("x", String(primary.x));
    data.set("y", String(primary.y));
    data.set("width", String(primary.width));
    data.set("notes", primary.notes);
    if (both && drafts.back.file) {
      data.set("secondFile", drafts.back.file);
      data.set("secondX", String(drafts.back.x));
      data.set("secondY", String(drafts.back.y));
      data.set("secondWidth", String(drafts.back.width));
      data.set("secondNotes", drafts.back.notes);
    }
    mutation.mutate({ data });
  };
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
        Heaven / Crea desde cero
      </p>
      <h1 className="mt-4 text-5xl leading-none sm:text-7xl">
        Taller de
        <br />
        personalización
      </h1>
      <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Compra una pieza de la colección o dale tu toque propio. Aquí eliges la prenda, subes tu
        diseño ya listo y ajustas cómo quieres colocarlo.
      </p>
      <div className="mt-9 flex flex-wrap gap-3 text-xs font-semibold">
        <span className="rounded-full border px-4 py-2">01 · Prenda</span>
        <span className="rounded-full border px-4 py-2">02 · Diseño</span>
        <span className="rounded-full border px-4 py-2">03 · Tu pedido</span>
      </div>
      {products.length === 0 ? (
        <div className="mt-10 rounded-3xl border p-8">
          <h2 className="text-2xl">Estamos preparando las prendas del taller</h2>
          <p className="mt-4 text-sm text-muted-foreground">
            En cuanto estén disponibles, podrás elegirlas aquí y personalizarlas.
          </p>
          <Link
            to="/catalogo"
            className="mt-6 inline-block rounded-full border px-6 py-3 text-sm font-semibold"
          >
            Explorar catálogo
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div className="min-w-0">
            <div role="group" aria-label="Vista de la prenda" className="mb-4 flex gap-2">
              {(["front", "back"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={mutation.isPending}
                  aria-label={value === "front" ? "Frente" : "Espalda"}
                  aria-pressed={side === value}
                  onClick={() => {
                    setSide(value);
                  }}
                  className={`rounded-full border px-5 py-2 text-sm ${side === value ? "bg-primary text-primary-foreground" : ""}`}
                >
                  {value === "front" ? "Frente" : "Espalda"}
                  {drafts[value].file ? " · ✓" : ""}
                </button>
              ))}
            </div>
            <div
              data-testid="workshop-preview"
              className="relative aspect-[4/5] overflow-hidden rounded-3xl border bg-secondary"
            >
              {photo ? (
                <img
                  src={imageUrl(photo.path)}
                  alt={`${product?.title} · ${side === "front" ? "Frente" : "Espalda"}`}
                  width={800}
                  height={1000}
                  fetchPriority="high"
                  className="size-full object-contain"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 300 360"
                    className="w-4/5 text-muted-foreground"
                  >
                    <path
                      d="M90 40 L125 25 Q150 65 175 25 L210 40 L280 105 L240 145 L210 120 L210 320 L90 320 L90 120 L60 145 L20 105 Z"
                      fill="var(--background)"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                  <p className="absolute bottom-6 px-6 text-xs text-muted-foreground">
                    Guía de ubicación ·{" "}
                    {product
                      ? `Falta la foto de ${side === "front" ? "frente" : "espalda"} de esta prenda`
                      : "Selecciona una prenda"}
                  </p>
                </div>
              )}
              {preview && (
                <img
                  src={preview}
                  alt="Tu diseño sobre la prenda"
                  className="absolute h-auto max-h-[65%] object-contain"
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: `${width}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                />
              )}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Vista previa orientativa, no una simulación exacta del estampado. Las proporciones y
              colores finales dependen del archivo y la prenda. Un PDF se adjunta como original, sin
              vista previa sobre la prenda.
            </p>
          </div>
          <fieldset disabled={mutation.isPending} className="min-w-0 space-y-7">
            <div>
              <h2 className="mb-4 text-xl font-bold">1 · Elige tu prenda</h2>
              <Select
                value={product?.id ?? ""}
                onValueChange={choose}
                disabled={mutation.isPending}
              >
                <SelectTrigger aria-label="Prenda del taller" className="w-full">
                  <SelectValue placeholder="Selecciona una prenda" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title} · {p.workshopOnly ? "Base del taller" : "Colección"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {product && (
                <>
                  <p className="mt-4 text-sm text-muted-foreground">{product.description}</p>
                  <div
                    role="group"
                    aria-label="Talla del taller"
                    className="mt-4 flex flex-wrap gap-2"
                  >
                    {product.variants.map((v) => (
                      <button
                        type="button"
                        key={v.id}
                        aria-pressed={v.id === variantId}
                        disabled={v.stock === 0}
                        onClick={() => {
                          setVariantId(v.id);
                          setSaved(false);
                        }}
                        className={`min-w-12 rounded-full border px-4 py-3 text-sm disabled:line-through disabled:opacity-40 ${v.id === variantId ? "bg-primary text-primary-foreground" : ""}`}
                      >
                        {v.size}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div>
              <h2 className="mb-4 text-xl font-bold">
                2 · Diseño de {side === "front" ? "frente" : "espalda"}
              </h2>
              <p className="mb-4 text-sm text-muted-foreground">
                Cada cara guarda su propio archivo y sus ajustes. Cambia entre Frente y Espalda para
                personalizar uno o ambos lados.
              </p>
              <p className="mb-4 text-xs" aria-live="polite">
                Frente: {drafts.front.file?.name ?? "Sin diseño"} · Espalda:{" "}
                {drafts.back.file?.name ?? "Sin diseño"}
              </p>
              <label htmlFor="workshop-file" className="text-sm">
                Diseño listo · PNG, JPG, WebP o PDF (máx. 10 MB)
              </label>
              <Input
                key={`${prenda}:${side}:${file?.name ?? "empty"}`}
                id="workshop-file"
                type="file"
                className="mt-3"
                accept={DESIGN_TYPES.join(",")}
                disabled={mutation.isPending}
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (!selected) {
                    setFile(null);
                    return;
                  }
                  try {
                    validateDesign(selected);
                    setFile(selected);
                  } catch (error) {
                    setFile(null);
                    e.target.value = "";
                    toast.error(error instanceof Error ? error.message : "Archivo inválido.");
                  }
                }}
              />
              {file && (
                <p className="mt-2 break-all text-xs">
                  {file.name} · {(file.size / (1024 * 1024)).toFixed(2)} MB
                  <button type="button" className="ml-3 underline" onClick={() => setFile(null)}>
                    Quitar diseño de {side === "front" ? "frente" : "espalda"}
                  </button>
                </p>
              )}
              <div className="mt-5 space-y-4">
                {[
                  {
                    id: "design-width",
                    label: "Tamaño del diseño",
                    value: width,
                    min: 10,
                    max: 55,
                    set: setWidth,
                  },
                  {
                    id: "design-x",
                    label: "Posición horizontal",
                    value: x,
                    min: 15,
                    max: 85,
                    set: setX,
                  },
                  {
                    id: "design-y",
                    label: "Posición vertical",
                    value: y,
                    min: 15,
                    max: 85,
                    set: setY,
                  },
                ].map((control) => (
                  <label htmlFor={control.id} key={control.id} className="block text-sm">
                    {control.label}
                    <span className="float-right text-xs text-muted-foreground">
                      {control.value}%
                    </span>
                    <input
                      id={control.id}
                      type="range"
                      min={control.min}
                      max={control.max}
                      value={control.value}
                      onChange={(e) => {
                        control.set(Number(e.target.value));
                        setSaved(false);
                      }}
                      className="mt-3 block w-full accent-current"
                    />
                  </label>
                ))}
              </div>
              <label htmlFor="design-notes" className="mt-5 block text-sm">
                Indicaciones para el taller
              </label>
              <Textarea
                id="design-notes"
                className="mt-3"
                maxLength={500}
                value={notes}
                placeholder="Ubicación, colores o tamaño deseado…"
                onChange={(e) => {
                  setNotes(e.target.value);
                  setSaved(false);
                }}
              />
            </div>
            <div className="rounded-2xl border p-6">
              <h2 className="text-xl font-bold">3 · Tu pieza personalizada</h2>
              {product && (
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt>Prenda</dt>
                    <dd>{formatPrice(product.price)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>
                      Personalización ·{" "}
                      {both ? "Frente + Espalda" : drafts.back.file ? "Espalda" : "Un lado"}
                    </dt>
                    <dd>{surcharge == null ? "Por definir" : formatPrice(surcharge)}</dd>
                  </div>
                  {total != null && (
                    <div className="flex justify-between gap-4 border-t pt-3 font-bold">
                      <dt>Total por unidad</dt>
                      <dd className="text-right">
                        {formatPrice(total)}
                        {settings.bsRate && (
                          <span className="block text-xs font-normal text-muted-foreground">
                            {formatBs(toBolivares(total, settings.bsRate))}
                          </span>
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
              {product && total == null && (
                <p className="mt-4 text-sm text-muted-foreground">
                  {both
                    ? "Aún no está definido el recargo de ambos lados. Quita un diseño para pedir un solo lado."
                    : "Esta prenda estará disponible cuando se confirme su precio de personalización."}
                </p>
              )}
              <button
                type="button"
                disabled={
                  !hydrated ||
                  !variant ||
                  !hasDesign ||
                  total == null ||
                  mutation.isPending ||
                  saved
                }
                onClick={() => void submit()}
                className="mt-5 w-full rounded-full bg-primary px-6 py-4 text-sm font-semibold text-primary-foreground disabled:opacity-40"
              >
                {mutation.isPending
                  ? "Guardando diseño…"
                  : saved
                    ? "Añadida al carrito"
                    : "Añadir personalizada al carrito"}
              </button>
              {saved ? (
                <Link
                  to="/pagar"
                  className="mt-4 block text-center text-sm font-semibold underline"
                >
                  Continuar al pago
                </Link>
              ) : (
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Necesitas una cuenta para guardar tu diseño de forma privada.{" "}
                  <Link to="/auth" search={{ redirect: "/taller" }} className="underline">
                    Entrar o crear cuenta
                  </Link>
                  . Elige la talla y adjunta el archivo antes de añadir.
                </p>
              )}
            </div>
          </fieldset>
        </div>
      )}
    </section>
  );
}
