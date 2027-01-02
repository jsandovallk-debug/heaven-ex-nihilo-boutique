import { DeliveryFields } from "@/components/DeliveryFields";
import { AboutFields } from "@/components/AboutFields";
import { ProductPageFields } from "@/components/ProductPageFields";
import { SizeGuideFields } from "@/components/SizeGuideFields";
import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { mapSettings, mapProduct, PRODUCT_SELECT, type StoreSettings } from "@/lib/catalog";
import { validatePaymentMethods, type PaymentMethod } from "@/lib/payment-methods";
import { updateBcvRate } from "@/lib/bcv.functions";
import { formatBs } from "@/lib/format";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AppearanceFields,
  FooterFields,
  HeroFields,
  SectionFields,
} from "@/components/SiteContentEditor";
import { isSafeLink, parseSiteContent, savedLogoPaths, siteProblem } from "@/lib/site-content";
import { CatalogViewFields, NavFields, OrderFields, SeoFields, ThemeFields, WorkshopRuleFields } from "@/components/SiteExtrasEditor";

export const Route = createFileRoute("/_authenticated/admin/ajustes")({
  head: () => ({
    meta: [
      { title: "Ajustes — Heaven Ex Nihilo" },
      { name: "description", content: "Gestiona los textos, pagos y envíos de Heaven Ex Nihilo." },
      { property: "og:title", content: "Ajustes — Heaven Ex Nihilo" },
      { property: "og:description", content: "Ajustes de la tienda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminSettingsPage,
});

function AdminSettingsPage() {
  const settings = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const [{ data, error }, status] = await Promise.all([
        supabase.from("store_settings").select("*").maybeSingle(),
        supabase.from("store_admin_status").select("bcv_error").maybeSingle(),
      ]);
      if (error) throw error;
      return mapSettings(data && { ...data, bcv_error: status.data?.bcv_error ?? null });
    },
    // A background refresh must not wipe what the owner is typing.
    refetchOnWindowFocus: false,
  });
  const [tab, setTab] = useState("general");

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl">Ajustes</h1>
      {settings.isPending && (
        <p className="py-16 text-center text-sm text-muted-foreground">Cargando ajustes…</p>
      )}
      {settings.isError && (
        <p role="alert" className="py-16 text-center text-sm text-destructive">
          No se pudieron cargar los ajustes.
        </p>
      )}
      {settings.data && (
        // Remount only when the saved values really changed, keeping the open tab.
        <SettingsForm
          key={JSON.stringify(settings.data)}
          initial={settings.data}
          tab={tab}
          onTabChange={setTab}
        />
      )}
      <AdminEmails />
    </div>
  );
}

interface SettingsDraft extends Omit<StoreSettings, "bsRate"> {
  bsRate: string;
}

function validate(draft: SettingsDraft): string | null {
  if (draft.brandName.trim().length < 2) return "Escribe el nombre de la marca.";
  const rate = draft.bsRate.trim();
  if (rate !== "" && !(Number(rate) > 0))
    return "La tasa debe ser un número mayor que 0, o quedar vacía.";
  if (!draft.site.hero.headline.trim()) return "Escribe el titular de la portada.";
  const links = [
    ["Instagram", draft.site.footer.instagram],
    ["TikTok", draft.site.footer.tiktok],
    ["Facebook", draft.site.footer.facebook],
  ] as const;
  for (const [name, value] of links) {
    if (value.trim() && !isSafeLink(value)) {
      return `El enlace de ${name} debe ser completo y empezar con https://`;
    }
  }
  const siteError = siteProblem(draft.site);
  if (siteError) return siteError;
  const paymentError = validatePaymentMethods(draft.paymentMethods);
  if (paymentError) return paymentError;
  return null;
}

function SettingsForm({
  initial,
  tab,
  onTabChange,
}: {
  initial: StoreSettings;
  tab: string;
  onTabChange: (tab: string) => void;
}) {
  const [draft, setDraft] = useState<SettingsDraft>({
    ...initial,
    bsRate: initial.bsRate != null ? String(initial.bsRate) : "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const products = useQuery({
    queryKey: ["admin", "featured-options"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(PRODUCT_SELECT)
        .eq("workshop_only", false)
        .eq("is_published", true)
        .order("position")
        .order("id")
        .limit(500);
      if (error) throw error;
      return data.map(mapProduct);
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const methods = draft.paymentMethods.map((m) => ({
        id: m.id,
        label: m.label.trim(),
        enabled: m.enabled,
        details: m.details.map((d) => ({ label: d.label.trim(), value: d.value.trim() })),
        proofRequired: m.proofRequired,
        pickupOnly: m.pickupOnly,
      }));
      const { error } = await supabase
        .from("store_settings")
        .update({
          brand_name: draft.brandName.trim(),
          brand_tagline: draft.brandTagline.trim(),
          home_eyebrow: draft.homeEyebrow.trim(),
          home_quote: draft.homeQuote.trim(),
          whatsapp_number: draft.whatsappNumber.trim(),
          shipping_carrier: draft.site.delivery.carriers.filter((c) => c.enabled).map((c) => c.name.trim()).join(" · "),
          shipping_details: draft.shippingDetails.trim(),
          ...(initial.bcvRate == null
            ? { bs_rate: draft.bsRate.trim() === "" ? null : Number(draft.bsRate) }
            : {}),
          payment_methods: methods as unknown as NonNullable<Json>,
          site_content: parseSiteContent(draft.site) as unknown as NonNullable<Json>,
        })
        .eq("id", true);
      if (error) throw error;
      // Keep a file when either saved logo still references it.
      const current = savedLogoPaths(parseSiteContent(draft.site));
      const replaced = savedLogoPaths(initial.site).filter((path) => !current.includes(path));
      if (replaced.length) {
        await supabase.storage.from("product-images").remove(replaced);
      }
    },
    onSuccess: async () => {
      toast.success("Ajustes guardados");
      await queryClient.invalidateQueries({ queryKey: ["catalog", "settings"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
    onError: () => setFormError("No se pudieron guardar los ajustes. Intenta de nuevo."),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;
    const problem = validate(draft);
    setFormError(problem);
    if (!problem) save.mutate();
  };

  const updateMethod = (
    id: PaymentMethod["id"],
    change: (method: PaymentMethod) => PaymentMethod,
  ) =>
    setDraft((d) => ({
      ...d,
      paymentMethods: d.paymentMethods.map((m) => (m.id === id ? change(m) : m)),
    }));

  const setSite = (site: StoreSettings["site"]) => setDraft((d) => ({ ...d, site }));

  const legendClass = "text-xs uppercase tracking-[0.25em] text-muted-foreground";

  return (
    <form onSubmit={handleSubmit} className="mt-10 space-y-10">
      <Tabs value={tab} onValueChange={onTabChange}>
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="portada">Portada</TabsTrigger>
          <TabsTrigger value="apariencia">Logo y franja</TabsTrigger>
          <TabsTrigger value="estilo">Colores y letras</TabsTrigger>
          <TabsTrigger value="menu">Menú</TabsTrigger>
          <TabsTrigger value="catalogo">Catálogo</TabsTrigger>
          <TabsTrigger value="secciones">Secciones</TabsTrigger>
          <TabsTrigger value="marca">Quiénes somos</TabsTrigger>
          <TabsTrigger value="redes">Redes y pie</TabsTrigger>
          <TabsTrigger value="pagos">Pagos</TabsTrigger>
          <TabsTrigger value="entrega">Envíos</TabsTrigger>
          <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
          <TabsTrigger value="taller">Taller</TabsTrigger>
          <TabsTrigger value="buscadores">Buscadores</TabsTrigger>
        </TabsList>
        <TabsContent value="general" className="mt-8 space-y-12">
          <fieldset className="space-y-5">
            <legend className={legendClass}>Marca y textos</legend>
            <div className="space-y-2 pt-3">
              <Label htmlFor="brandName">Nombre de la marca</Label>
              <Input
                id="brandName"
                maxLength={80}
                value={draft.brandName}
                onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brandTagline">Frase de la marca</Label>
              <Input
                id="brandTagline"
                maxLength={160}
                value={draft.brandTagline}
                onChange={(e) => setDraft({ ...draft, brandTagline: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="homeEyebrow">Texto pequeño de la portada</Label>
              <Input
                id="homeEyebrow"
                maxLength={60}
                value={draft.homeEyebrow}
                onChange={(e) => setDraft({ ...draft, homeEyebrow: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="homeQuote">Mensaje al final de la portada</Label>
              <Textarea
                id="homeQuote"
                rows={3}
                maxLength={400}
                value={draft.homeQuote}
                onChange={(e) => setDraft({ ...draft, homeQuote: e.target.value })}
              />
            </div>
          </fieldset>

          <fieldset className="space-y-5">
            <legend className={legendClass}>WhatsApp y envíos</legend>
            <div className="space-y-2 pt-3">
              <Label htmlFor="whatsappNumber">WhatsApp con código de país</Label>
              <Input
                id="whatsappNumber"
                value={draft.whatsappNumber}
                onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shippingDetails">Condiciones de envío</Label>
              <Textarea
                id="shippingDetails"
                rows={4}
                maxLength={1200}
                value={draft.shippingDetails}
                onChange={(e) => setDraft({ ...draft, shippingDetails: e.target.value })}
              />
            </div>
          </fieldset>
        </TabsContent>
        <TabsContent value="entrega" className="mt-8 space-y-12">
          <DeliveryFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="portada" className="mt-8 space-y-12">
          {products.isError && (
            <p role="alert" className="text-sm text-destructive">
              No se pudieron cargar las fotos. Intenta recargar la página.
            </p>
          )}
          {products.isPending && <p role="status">Cargando fotos…</p>}
          <HeroFields
            site={draft.site}
            onChange={setSite}
            products={products.data ?? []}
            autoStats={[
              draft.site.delivery.carriers.filter((c) => c.enabled).map((c) => c.name).join(" · ") || "Domicilio",
              `${draft.paymentMethods.filter((m) => m.enabled).length} métodos`,
            ]}
          />
        </TabsContent>
        <TabsContent value="apariencia" className="mt-8 space-y-12">
          <AppearanceFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="estilo" className="mt-8 space-y-12">
          <ThemeFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="menu" className="mt-8 space-y-12">
          <NavFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="catalogo" className="mt-8 space-y-12">
          <CatalogViewFields site={draft.site} onChange={setSite} />
          <ProductPageFields site={draft.site} onChange={setSite} />
          <SizeGuideFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="pedidos" className="mt-8 space-y-12">
          <OrderFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="taller" className="mt-8 space-y-12">
          <WorkshopRuleFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="buscadores" className="mt-8 space-y-12">
          <SeoFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="marca" className="mt-8 space-y-12">
          <AboutFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="secciones" className="mt-8 space-y-12">
          <SectionFields site={draft.site} onChange={setSite} />
        </TabsContent>
        <TabsContent value="redes" className="mt-8 space-y-12">
          <FooterFields site={draft.site} onChange={setSite} brandName={draft.brandName} />
        </TabsContent>
        <TabsContent value="pagos" className="mt-8 space-y-12">
          <BcvRateSection settings={initial} />
          {initial.bcvRate == null && (
            <div className="space-y-2">
              <Label htmlFor="bsRate">Tasa manual · Bolívares por 1 US$</Label>
              <Input
                id="bsRate"
                inputMode="decimal"
                className="max-w-48"
                placeholder="Vacío = no mostrar"
                value={draft.bsRate}
                onChange={(e) => setDraft({ ...draft, bsRate: e.target.value.replace(",", ".") })}
              />
              <p className="text-xs text-muted-foreground">
                Mantén aquí tu tasa mientras se habilita la consulta automática.
              </p>
            </div>
          )}

          <fieldset>
            <legend className={legendClass}>Métodos de pago</legend>
            <p className="mt-3 text-sm text-muted-foreground">
              Pagos manuales con comprobante. Añade el nombre y tus datos para recibir el pago; no
              se realizan cobros automáticos. Para efectivo, apaga «Pedir comprobante» y enciende
              «Solo con retiro en persona».
            </p>
            <button
              type="button"
              className="mt-4 inline-flex items-center gap-2 border border-foreground px-4 py-2 text-sm"
              onClick={() =>
                setDraft((d) => ({
                  ...d,
                  paymentMethods: [
                    ...d.paymentMethods,
                    {
                      id: `metodo_${crypto.randomUUID()}`,
                      label: "Nuevo método",
                      enabled: false,
                      details: [],
                      proofRequired: true,
                      pickupOnly: false,
                    },
                  ],
                }))
              }
            >
              <Plus className="size-4" /> Añadir método de pago
            </button>
            <div className="mt-5 space-y-6">
              {draft.paymentMethods.map((method) => (
                <div key={method.id} className="border border-border p-5">
                  <div className="flex items-center justify-between gap-4">
                    <label className="min-w-0 flex-1 text-sm">
                      Nombre del método
                      <Input
                        aria-label={`Nombre de ${method.label || "método"}`}
                        maxLength={80}
                        value={method.label}
                        onChange={(e) =>
                          updateMethod(method.id, (m) => ({ ...m, label: e.target.value }))
                        }
                        className="mt-2"
                      />
                    </label>
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor={`enabled-${method.id}`}
                        className="text-xs text-muted-foreground"
                      >
                        {method.enabled ? "Activo" : "Inactivo"}
                      </Label>
                      <Switch
                        id={`enabled-${method.id}`}
                        aria-label={`Activar ${method.label}`}
                        checked={method.enabled}
                        onCheckedChange={(checked) =>
                          updateMethod(method.id, (m) => ({ ...m, enabled: checked }))
                        }
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`proof-${method.id}`}
                        checked={method.proofRequired}
                        onCheckedChange={(checked) =>
                          updateMethod(method.id, (m) => ({ ...m, proofRequired: checked }))
                        }
                      />
                      <Label htmlFor={`proof-${method.id}`}>
                        Pedir comprobante y referencia · {method.label}
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`pickup-${method.id}`}
                        checked={method.pickupOnly}
                        onCheckedChange={(checked) =>
                          updateMethod(method.id, (m) => ({ ...m, pickupOnly: checked }))
                        }
                      />
                      <Label htmlFor={`pickup-${method.id}`}>
                        Solo con retiro en persona · {method.label}
                      </Label>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-3">
                    {method.details.map((detail, index) => (
                      <li
                        key={index}
                        className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]"
                      >
                        <Input
                          aria-label={`${method.label}: nombre del dato ${index + 1}`}
                          placeholder="Dato (p. ej. Banco)"
                          maxLength={100}
                          value={detail.label}
                          onChange={(e) =>
                            updateMethod(method.id, (m) => ({
                              ...m,
                              details: m.details.map((d, i) =>
                                i === index ? { ...d, label: e.target.value } : d,
                              ),
                            }))
                          }
                        />
                        <Input
                          aria-label={`${method.label}: ${detail.label || `dato ${index + 1}`}`}
                          placeholder="Valor"
                          maxLength={500}
                          value={detail.value}
                          onChange={(e) =>
                            updateMethod(method.id, (m) => ({
                              ...m,
                              details: m.details.map((d, i) =>
                                i === index ? { ...d, value: e.target.value } : d,
                              ),
                            }))
                          }
                        />
                        <button
                          type="button"
                          aria-label={`Quitar ${detail.label || "dato"} de ${method.label}`}
                          onClick={() =>
                            updateMethod(method.id, (m) => ({
                              ...m,
                              details: m.details.filter((_, i) => i !== index),
                            }))
                          }
                          className="row-span-2 col-start-2 row-start-1 inline-flex size-9 items-center justify-center border border-border hover:border-foreground sm:col-start-auto sm:row-start-auto sm:row-span-1"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() =>
                      updateMethod(method.id, (m) => ({
                        ...m,
                        details: [...m.details, { label: "", value: "" }],
                      }))
                    }
                    disabled={method.details.length >= 20}
                    className="mt-4 inline-flex items-center gap-2 text-sm underline underline-offset-4 disabled:opacity-50"
                  >
                    <Plus className="size-4" /> Agregar dato
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar ${method.label}`}
                    className="ml-5 mt-4 text-sm underline underline-offset-4"
                    onClick={() => {
                      if (
                        window.confirm(
                          `¿Eliminar ${method.label}? Los pedidos anteriores conservarán su nombre.`,
                        )
                      )
                        setDraft((d) => ({
                          ...d,
                          paymentMethods: d.paymentMethods.filter((m) => m.id !== method.id),
                        }));
                    }}
                  >
                    Eliminar método
                  </button>
                </div>
              ))}
            </div>
          </fieldset>
        </TabsContent>
      </Tabs>

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}
      <button
        type="submit"
        disabled={save.isPending}
        className="inline-flex h-12 min-w-44 items-center justify-center bg-primary px-8 text-xs uppercase tracking-[0.2em] text-primary-foreground hover:bg-primary/85 disabled:opacity-50"
      >
        {save.isPending ? <Loader2 className="size-4 animate-spin" /> : "Guardar ajustes"}
      </button>
    </form>
  );
}

function BcvRateSection({ settings }: { settings: StoreSettings }) {
  const queryClient = useQueryClient();
  const update = useServerFn(updateBcvRate);
  const refresh = useMutation({
    mutationFn: () => update(),
    onSuccess: async (result) => {
      if (!result.ok) toast.error(result.error);
      else if (result.applied) toast.success("Tasa del BCV actualizada");
      else
        toast.success(
          `Consulta correcta. La tasa ${formatBs(result.rate)} entra en vigencia el ${result.valueDate.split("-").reverse().join("/")}; hasta entonces se mantiene la actual.`,
        );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["catalog", "settings"] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "settings"] }),
      ]);
    },
    onError: () => toast.error("No se pudo actualizar la tasa. Intenta de nuevo."),
  });
  return (
    <fieldset className="space-y-3">
      <legend className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
        Tasa en bolívares · Consulta al BCV
      </legend>
      <div className="space-y-3 rounded-lg border border-border p-5">
        <p className="text-sm">Bolívares por 1 US$</p>
        <p className="font-display text-3xl">
          {settings.bsRate != null ? formatBs(settings.bsRate) : "Sin tasa disponible"}
        </p>
        {settings.bcvValueDate ? (
          <p className="text-sm">
            Fecha valor BCV: {settings.bcvValueDate.split("-").reverse().join("/")}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Pendiente de la primera consulta al BCV. La tasa guardada aún no está verificada con esa
            fuente.
          </p>
        )}
        {settings.bcvCheckedAt && (
          <p className="text-xs text-muted-foreground">
            Última consulta:{" "}
            {new Intl.DateTimeFormat("es-VE", {
              dateStyle: "short",
              timeStyle: "short",
              timeZone: "America/Caracas",
            }).format(new Date(settings.bcvCheckedAt))}{" "}
            (Venezuela)
          </p>
        )}
        {settings.bcvError && (
          <p role="alert" className="text-sm text-destructive">
            {settings.bcvError}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Se consulta al BCV automáticamente cada hora. Una tasa publicada para el próximo día hábil
          se aplica cuando llega su fecha valor. Si el BCV no responde, se mantiene la última tasa
          guardada.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={refresh.isPending}
            onClick={() => refresh.mutate()}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-foreground px-5 text-xs uppercase tracking-[0.12em] disabled:opacity-50"
          >
            {refresh.isPending && <Loader2 className="size-4 animate-spin" />}
            {refresh.isPending ? "Consultando BCV…" : "Actualizar desde BCV"}
          </button>
          <a
            href="https://www.bcv.org.ve/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs underline underline-offset-4"
          >
            Ver fuente oficial ↗
          </a>
        </div>
      </div>
    </fieldset>
  );
}

function AdminEmails() {
  const { user } = Route.useRouteContext();
  const [email, setEmail] = useState("");
  const queryClient = useQueryClient();

  const admins = useQuery({
    queryKey: ["admin", "emails"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_emails")
        .select("email")
        .order("created_at");
      if (error) throw error;
      return data.map((row) => row.email);
    },
  });

  const add = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await supabase.from("admin_emails").insert({ email: value });
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: async () => {
      setEmail("");
      toast.success("Administrador agregado");
      await queryClient.invalidateQueries({ queryKey: ["admin", "emails"] });
    },
    onError: () => toast.error("No se pudo agregar el correo."),
  });

  const remove = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await supabase.rpc("remove_admin", { p_email: value });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Administrador quitado");
      await queryClient.invalidateQueries({ queryKey: ["admin", "emails"] });
    },
    onError: () => toast.error("No se pudo quitar el correo."),
  });

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      toast.error("Escribe un correo válido.");
      return;
    }
    add.mutate(value);
  };

  return (
    <section className="mt-16 border-t border-border pt-10">
      <h2 className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Administradores</h2>
      <p className="mt-3 text-sm text-muted-foreground">
        Las personas con estos correos pueden entrar al panel con su cuenta de Google o de Lovable.
      </p>
      <ul className="mt-5 divide-y divide-border border-y border-border">
        {admins.data?.map((value) => (
          <li
            key={value}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3 text-sm"
          >
            <span className="truncate">{value}</span>
            {value === user.email.toLowerCase() ? (
              <span className="text-xs text-muted-foreground">Tú</span>
            ) : (
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => {
                  if (window.confirm(`¿Quitar el acceso de ${value}?`)) remove.mutate(value);
                }}
                className="text-xs underline underline-offset-4"
              >
                Quitar
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        onSubmit={handleAdd}
        className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3"
      >
        <div className="space-y-2">
          <Label htmlFor="adminEmail">Agregar correo</Label>
          <Input
            id="adminEmail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={add.isPending}
          className="inline-flex h-9 items-center justify-center border border-foreground px-5 text-xs uppercase tracking-[0.2em] hover:bg-foreground hover:text-background disabled:opacity-50"
        >
          Agregar
        </button>
      </form>
    </section>
  );
}
