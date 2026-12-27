import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { LegalDocument } from "@/lib/site-content";

export function LegalDocumentDialog({ document, brandName, open, onOpenChange }: {
  document: LegalDocument;
  brandName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const date = document.effectiveDate.split("-").reverse().join("/");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel="Cerrar documento" className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl gap-0 overflow-hidden rounded-lg p-0">
        <DialogHeader className="border-b border-border px-6 py-6 pr-12 text-left">
          <DialogDescription className="mb-3 text-xs uppercase tracking-[0.15em]">
            {brandName}{date ? ` · Vigente desde el ${date}` : ""}
          </DialogDescription>
          <DialogTitle className="font-display text-2xl leading-tight sm:text-3xl">{document.title}</DialogTitle>
        </DialogHeader>
        <div tabIndex={0} role="region" aria-label="Contenido del documento" className="max-h-[60dvh] overflow-y-auto overscroll-contain px-6 py-6 text-sm leading-7 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
          <div className="space-y-6">
            {document.body.replaceAll("{marca}", brandName).split(/\n\s*\n/).map((block, index) => {
              const [heading, ...lines] = block.split("\n");
              return /^\d+\.\s/.test(heading ?? "") && lines.length > 0
                ? <section key={index}><h3 className="mb-1 font-semibold">{heading}</h3><p className="whitespace-pre-wrap break-words">{lines.join("\n")}</p></section>
                : <p key={index} className="whitespace-pre-wrap break-words">{block}</p>;
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}