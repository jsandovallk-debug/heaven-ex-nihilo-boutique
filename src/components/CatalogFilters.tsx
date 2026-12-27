import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Collection } from "@/lib/catalog";
import {
  activeFilterCount,
  SORT_OPTIONS,
  type CatalogSearch,
  type FilterOptions,
} from "@/lib/catalog-filters";
import { colorKey } from "@/lib/product-variants";
import type { CatalogView } from "@/lib/site-extras";

const ALL = "todas";

function Choice({
  id,
  label,
  value,
  all,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string | undefined;
  all: string;
  options: Array<{ value: string; label: string; hex?: string }>;
  onChange: (value: string | undefined) => void;
}) {
  // A value from an old link that no longer exists still shows, so it can be cleared.
  const current = options.find((o) => colorKey(o.value) === colorKey(value))?.value ?? value;
  const list = current && !options.some((o) => o.value === current) ? [...options, { value: current, label: current }] : options;
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id} className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </Label>
      <Select value={current ?? ALL} onValueChange={(next) => onChange(next === ALL ? undefined : next)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{all}</SelectItem>
          {list.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <span className="inline-flex items-center gap-2">
                {option.hex && (
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-full border border-border"
                    style={{ backgroundColor: option.hex }}
                  />
                )}
                {option.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function PriceInput({
  id,
  label,
  value,
  onCommit,
}: {
  id: string;
  label: string;
  value: number | undefined;
  onCommit: (value: number | undefined) => void;
}) {
  const commit = (raw: string) => {
    const n = Number(raw.replace(",", "."));
    onCommit(raw.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : undefined);
  };
  return (
    <Input
      // Remounts when the address changes, so "Limpiar filtros" also empties the box.
      key={value ?? "empty"}
      id={id}
      aria-label={label}
      inputMode="decimal"
      placeholder={label}
      defaultValue={value ?? ""}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit(e.currentTarget.value);
      }}
    />
  );
}

export function CatalogFilters({
  search,
  options,
  collections,
  onChange,
  onClear,
  view,
}: {
  /** Which filters the owner shows, and the order used when the visitor picks none. */
  view: Pick<CatalogView, "filters" | "defaultSort">;
  search: CatalogSearch;
  options: FilterOptions;
  collections: Collection[];
  onChange: (patch: { [K in keyof CatalogSearch]?: CatalogSearch[K] | undefined }) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const active = activeFilterCount(search);
  const show = view.filters;
  const hasPanel = show.collection || show.category || show.size || show.color || show.price || show.available;
  return (
    <div className="mb-10 space-y-4">
      {(show.search || show.sort || hasPanel) && <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        {show.search ? <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Buscar prendas"
            placeholder="Buscar prendas"
            className="pl-9"
            maxLength={80}
            value={search.q ?? ""}
            onChange={(e) => onChange({ q: e.target.value || undefined })}
          />
        </div> : <span />}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 sm:grid-cols-1">
          {hasPanel && <button
            type="button"
            aria-expanded={open}
            aria-controls="catalog-filters"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold md:hidden"
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            Filtros{active > 0 ? ` (${active})` : ""}
          </button>}
          {show.sort && <Select
            value={search.orden ?? view.defaultSort}
            onValueChange={(value) => onChange({ orden: value === view.defaultSort ? undefined : value })}
          >
            <SelectTrigger aria-label="Ordenar" className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>}
        </div>
      </div>}

      {hasPanel && <div
        id="catalog-filters"
        className={`${open ? "grid" : "hidden md:grid"} grid-cols-2 items-end gap-4 border border-border p-4 md:grid-cols-4 lg:grid-cols-6`}
      >
        {show.collection && collections.length > 0 && (
          <Choice
            id="filter-collection"
            label="Colección"
            all="Todas"
            value={search.coleccion}
            options={collections.map((c) => ({ value: c.handle, label: c.name }))}
            onChange={(coleccion) => onChange({ coleccion })}
          />
        )}
        {show.category && <Choice
          id="filter-category"
          label="Categoría"
          all="Todas"
          value={search.categoria}
          options={options.categories.map((c) => ({ value: c, label: c }))}
          onChange={(categoria) => onChange({ categoria })}
        />}
        {show.size && <Choice
          id="filter-size"
          label="Talla"
          all="Todas"
          value={search.talla}
          options={options.sizes.map((s) => ({ value: s, label: s }))}
          onChange={(talla) => onChange({ talla })}
        />}
        {show.color && options.colors.length > 0 && (
          <Choice
            id="filter-color"
            label="Color"
            all="Todos"
            value={search.color}
            options={options.colors.map((c) => ({ value: c.name, label: c.name, hex: c.hex }))}
            onChange={(color) => onChange({ color })}
          />
        )}
        {show.price && <fieldset className="min-w-0 space-y-2">
          <legend className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Precio (US$)</legend>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <PriceInput id="filter-min" label="Mínimo" value={search.min} onCommit={(min) => onChange({ min: min || undefined })} />
            <PriceInput id="filter-max" label="Máximo" value={search.max} onCommit={(max) => onChange({ max })} />
          </div>
        </fieldset>}
        {show.available && <div className="flex min-h-9 items-center gap-3">
          <Switch
            id="filter-available"
            checked={search.disponibles === true}
            onCheckedChange={(checked) => onChange({ disponibles: checked ? true : undefined })}
          />
          <Label htmlFor="filter-available" className="text-xs">
            Solo disponibles
          </Label>
        </div>}
      </div>}

      {active > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold underline underline-offset-4"
        >
          <X className="size-4" aria-hidden="true" />
          Limpiar filtros
        </button>
      )}
    </div>
  );
}
