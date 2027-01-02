import { Ruler } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SizeTable } from "@/lib/size-guide";

/** Link under the size buttons that opens the store's size chart. */
export function SizeGuide({ label, title, note, table }: { label: string; title: string; note: string; table: SizeTable }) {
  return (
    <Dialog>
      <DialogTrigger className="mt-4 flex w-fit min-h-10 items-center gap-2 text-xs uppercase tracking-[0.2em] underline underline-offset-4">
        <Ruler className="size-4" aria-hidden="true" />
        {label}
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl uppercase">{title}</DialogTitle>
          <DialogDescription className={note ? "whitespace-pre-line" : "sr-only"}>
            {note || "Medidas por talla"}
          </DialogDescription>
        </DialogHeader>
        <Table>
          <TableHeader>
            <TableRow>
              {table.columns.map((heading, index) => (
                <TableHead key={index} className="text-xs uppercase tracking-widest text-foreground">{heading}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.rows.map((row, index) => (
              <TableRow key={index}>
                {row.map((value, column) => (
                  <TableCell key={column} className={column === 0 ? "font-semibold" : "tabular-nums"}>{value || "—"}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}
