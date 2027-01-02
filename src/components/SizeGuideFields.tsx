import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Toggle, addButton, hintClass, iconButton, legendClass, usePatch, type EditorProps } from "@/components/SiteContentEditor";
import { MAX_SIZE_CELL, MAX_SIZE_COLUMNS, MAX_SIZE_HEADING, MAX_SIZE_ROWS, MIN_SIZE_COLUMNS } from "@/lib/size-guide";

export function SizeGuideFields(props: EditorProps) {
  const patch = usePatch(props);
  const page = props.site.productPage;
  const { columns, rows } = page.sizeTable;
  const setTable = (next: { columns?: string[]; rows?: string[][] }) =>
    patch("productPage", { sizeTable: { columns, rows, ...next } });
  return (
    <fieldset className="space-y-5">
      <legend className={legendClass}>Guía de tallas</legend>
      <Toggle id="pageSizeGuideEnabled" label="Mostrar la guía de tallas en la ficha" checked={page.sizeGuideEnabled} onChange={(sizeGuideEnabled) => patch("productPage", { sizeGuideEnabled })} />
      <Field id="pageSizeGuideLabel" label="Texto del enlace de la guía"><Input id="pageSizeGuideLabel" maxLength={40} value={page.sizeGuideLabel} onChange={(e) => patch("productPage", { sizeGuideLabel: e.target.value })} /></Field>
      <Field id="pageSizeGuideTitle" label="Título de la ventana de la guía"><Input id="pageSizeGuideTitle" maxLength={60} value={page.sizeGuideTitle} onChange={(e) => patch("productPage", { sizeGuideTitle: e.target.value })} /></Field>
      <Field id="pageSizeGuideNote" label="Nota de la guía" hint="Por ejemplo cómo medir o el tipo de corte. Déjala vacía para no mostrarla."><Textarea id="pageSizeGuideNote" rows={3} maxLength={600} value={page.sizeGuideNote} onChange={(e) => patch("productPage", { sizeGuideNote: e.target.value })} /></Field>
      <div className="space-y-3">
        <p className="text-sm font-medium">Tabla de medidas</p>
        <div className="overflow-x-auto pb-2">
          <div className="grid w-max gap-2" style={{ gridTemplateColumns: `repeat(${columns.length}, 8.5rem) 2.25rem` }}>
            {columns.map((heading, column) => (
              <div key={`h-${column}`} className="space-y-2">
                <Input aria-label={`Nombre de la columna ${column + 1}`} maxLength={MAX_SIZE_HEADING} value={heading} className="font-semibold"
                  onChange={(e) => setTable({ columns: columns.map((v, i) => (i === column ? e.target.value : v)) })} />
                {column > 0 && columns.length > MIN_SIZE_COLUMNS && (
                  <button type="button" className="text-xs underline underline-offset-4" aria-label={`Quitar columna ${column + 1}`}
                    onClick={() => setTable({ columns: columns.filter((_, i) => i !== column), rows: rows.map((row) => row.filter((_, i) => i !== column)) })}>
                    Quitar columna
                  </button>
                )}
              </div>
            ))}
            <span />
            {rows.map((row, index) => (
              <div key={`r-${index}`} className="contents">
                {columns.map((_, column) => (
                  <Input key={column} aria-label={`Fila ${index + 1}, columna ${column + 1}`} maxLength={MAX_SIZE_CELL} value={row[column] ?? ""}
                    onChange={(e) => setTable({ rows: rows.map((r, i) => (i === index ? columns.map((__, c) => (c === column ? e.target.value : r[c] ?? "")) : r)) })} />
                ))}
                <button type="button" className={iconButton} aria-label={`Quitar fila ${index + 1}`} onClick={() => setTable({ rows: rows.filter((_, i) => i !== index) })}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {rows.length < MAX_SIZE_ROWS && (
            <button type="button" className={addButton} onClick={() => setTable({ rows: [...rows, columns.map(() => "")] })}><Plus className="size-4" />Añadir talla</button>
          )}
          {columns.length < MAX_SIZE_COLUMNS && (
            <button type="button" className={addButton} onClick={() => setTable({ columns: [...columns, "Medida"], rows: rows.map((row) => [...row, ""]) })}><Plus className="size-4" />Añadir columna</button>
          )}
        </div>
        <p className={hintClass}>La primera columna es el nombre de la talla. Las tallas sin nombre y las columnas sin título no se muestran. La misma tabla aparece en todas las prendas; sin tallas, la guía se oculta.</p>
      </div>
    </fieldset>
  );
}
