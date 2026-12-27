import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { slugify } from "@/lib/admin-orders";
import { BRAND_NAME } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/admin/colecciones")({
  head: () => ({
    meta: [
      { title: `Colecciones · Administración — ${BRAND_NAME}` },
      { name: "description", content: "Crea y ordena las colecciones de la tienda." },
      { property: "og:title", content: `Colecciones · Administración — ${BRAND_NAME}` },
      { property: "og:description", content: "Crea y ordena las colecciones de la tienda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminCollections,
});

interface CollectionRow {
  id: string;
  handle: string;
  name: string;
  description: string;
  position: number;
  is_visible: boolean;
}

function isDuplicate(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

function AdminCollections() {
  const queryClient = useQueryClient();
  const collections = useQuery({
    queryKey: ["admin", "collections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("collections")
        .select("id, handle, name, description, position, is_visible")
        .order("position")
        .order("created_at")
        .limit(200);
      if (error) throw error;
      return data;
    },
  });
  // Only the collection of each garment is needed to count them.
  const counts = useQuery({
    queryKey: ["admin", "collection-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("collection_id")
        .not("collection_id", "is", null)
        .limit(1000);
      if (error) throw error;
      const map = new Map<string, number>();
      for (const row of data) if (row.collection_id) map.set(row.collection_id, (map.get(row.collection_id) ?? 0) + 1);
      return map;
    },
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  };

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () => {
      const values = {
        name: name.trim(),
        description: description.trim(),
        position: Math.max(-1, ...(collections.data ?? []).map((c) => c.position)) + 1,
      };
      const handle = slugify(values.name) || "coleccion";
      let created = await supabase.from("collections").insert({ ...values, handle });
      if (isDuplicate(created.error)) {
        created = await supabase
          .from("collections")
          .insert({ ...values, handle: `${handle.slice(0, 70)}-${Math.random().toString(36).slice(2, 6)}` });
      }
      if (created.error) throw created.error;
    },
    onSuccess: async () => {
      toast.success("Colección creada");
      setName("");
      setDescription("");
      await refresh();
    },
    onError: () => setFormError("No se pudo crear la colección. Intenta de nuevo."),
  });

  const move = useMutation({
    mutationFn: async ({ index, step }: { index: number; step: -1 | 1 }) => {
      const list = [...(collections.data ?? [])];
      const [item] = list.splice(index, 1);
      if (!item) return;
      list.splice(index + step, 0, item);
      for (const [position, row] of list.entries()) {
        if (row.position === position) continue;
        const { error } = await supabase.from("collections").update({ position }).eq("id", row.id);
        if (error) throw error;
      }
    },
    onSuccess: refresh,
    onError: () => toast.error("No se pudo cambiar el orden."),
  });

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    if (create.isPending) return;
    if (name.trim().length === 0) {
      setFormError("Escribe el nombre de la colección.");
      return;
    }
    if ((collections.data ?? []).some((c) => c.name.trim().toLocaleLowerCase("es") === name.trim().toLocaleLowerCase("es"))) {
      setFormError("Ya existe una colección con ese nombre.");
      return;
    }
    setFormError(null);
    create.mutate();
  };

  const list = collections.data ?? [];
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl">Colecciones</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Agrupa tus prendas por colección. El catálogo las muestra en este mismo orden y permite
        filtrar por cada una. Para poner una prenda en una colección, ábrela en{" "}
        <Link to="/admin/prendas" className="underline underline-offset-4">
          Prendas
        </Link>{" "}
        y elige su colección.
      </p>

      <form onSubmit={handleCreate} className="mt-8 space-y-4 rounded-2xl border border-border p-5">
        <h2 className="text-sm font-semibold">Nueva colección</h2>
        <div className="space-y-2">
          <Label htmlFor="new-collection-name">Nombre de la colección</Label>
          <Input id="new-collection-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-collection-description">Descripción (opcional)</Label>
          <Textarea
            id="new-collection-description"
            rows={2}
            maxLength={300}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        {formError && (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        )}
        <button
          type="submit"
          disabled={create.isPending}
          className="inline-flex h-11 items-center justify-center bg-primary px-6 text-xs uppercase tracking-[0.2em] text-primary-foreground disabled:opacity-50"
        >
          Crear colección
        </button>
      </form>

      {collections.isPending && <p className="py-16 text-center text-sm text-muted-foreground">Cargando colecciones…</p>}
      {collections.isError && (
        <p role="alert" className="py-16 text-center text-sm text-destructive">
          No se pudieron cargar las colecciones.
        </p>
      )}
      {collections.data?.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">
          Aún no hay colecciones. Crea la primera para empezar a organizar tus prendas.
        </p>
      )}

      <ul className="mt-8 space-y-5">
        {list.map((row, index) => (
          <li key={row.id}>
            <CollectionCard
              // Shows what is stored after every save.
              key={`${row.id}-${collections.dataUpdatedAt}`}
              row={row}
              count={counts.data?.get(row.id) ?? 0}
              names={list.filter((c) => c.id !== row.id).map((c) => c.name)}
              canMoveUp={index > 0 && !move.isPending}
              canMoveDown={index < list.length - 1 && !move.isPending}
              onMove={(step) => move.mutate({ index, step })}
              onSaved={refresh}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function CollectionCard({
  row,
  count,
  names,
  canMoveUp,
  canMoveDown,
  onMove,
  onSaved,
}: {
  row: CollectionRow;
  count: number;
  names: string[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (step: -1 | 1) => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(row.name);
  const [description, setDescription] = useState(row.description);
  const [visible, setVisible] = useState(row.is_visible);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const { error: failed } = await supabase
        .from("collections")
        .update({ name: name.trim(), description: description.trim(), is_visible: visible })
        .eq("id", row.id);
      if (failed) throw failed;
    },
    onSuccess: async () => {
      toast.success("Colección guardada");
      await onSaved();
    },
    onError: () => setError("No se pudo guardar la colección."),
  });
  const remove = useMutation({
    mutationFn: async () => {
      const { error: failed } = await supabase.from("collections").delete().eq("id", row.id);
      if (failed) throw failed;
    },
    onSuccess: async () => {
      toast.success("Colección eliminada");
      await onSaved();
    },
    onError: () => setError("No se pudo eliminar la colección."),
  });

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;
    if (name.trim().length === 0) return setError("Escribe el nombre de la colección.");
    if (names.some((other) => other.trim().toLocaleLowerCase("es") === name.trim().toLocaleLowerCase("es")))
      return setError("Ya existe una colección con ese nombre.");
    setError(null);
    save.mutate();
  };
  const handleRemove = () => {
    const note = count > 0 ? ` Sus ${count} prendas no se borran: quedan sin colección.` : "";
    if (window.confirm(`¿Eliminar la colección «${row.name}»?${note}`)) remove.mutate();
  };

  const busy = save.isPending || remove.isPending;
  return (
    <form onSubmit={handleSave} aria-label={`Colección ${row.name}`} className="space-y-4 rounded-2xl border border-border p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 truncate text-xs uppercase tracking-[0.15em] text-muted-foreground">
          {count} {count === 1 ? "prenda" : "prendas"} · {row.is_visible ? "Visible" : "Oculta"}
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            aria-label={`Subir ${row.name}`}
            disabled={!canMoveUp}
            onClick={() => onMove(-1)}
            className="grid size-11 place-items-center border border-border disabled:opacity-30"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Bajar ${row.name}`}
            disabled={!canMoveDown}
            onClick={() => onMove(1)}
            className="grid size-11 place-items-center border border-border disabled:opacity-30"
          >
            <ArrowDown className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`name-${row.id}`}>Nombre</Label>
        <Input id={`name-${row.id}`} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`description-${row.id}`}>Descripción</Label>
        <Textarea
          id={`description-${row.id}`}
          rows={2}
          maxLength={300}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="flex items-center gap-3">
        <Switch id={`visible-${row.id}`} checked={visible} onCheckedChange={setVisible} />
        <Label htmlFor={`visible-${row.id}`}>Mostrar en la tienda</Label>
      </div>
      <p className="text-xs text-muted-foreground">
        Si la ocultas, sus prendas siguen a la venta en el catálogo, sin el nombre de la colección.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-11 items-center justify-center bg-primary px-6 text-xs uppercase tracking-[0.2em] text-primary-foreground disabled:opacity-50"
        >
          Guardar colección
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={handleRemove}
          className="min-h-11 text-xs text-destructive underline underline-offset-4 disabled:opacity-50"
        >
          Eliminar colección
        </button>
      </div>
    </form>
  );
}
