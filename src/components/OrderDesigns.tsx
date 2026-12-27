import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getWorkshopDesigns, openWorkshopDesign } from "@/lib/workshop.functions";
export function OrderDesigns({ orderId }: { orderId: string }) {
  const read = useServerFn(getWorkshopDesigns);
  const open = useServerFn(openWorkshopDesign);
  const [url, setUrl] = useState("");
  const designs = useQuery({
    queryKey: ["customer", "order-designs", orderId],
    queryFn: () => read({ data: { orderId } }),
  });
  const download = useMutation({
    mutationFn: open,
    onMutate: () => setUrl(""),
    onSuccess: (data) => setUrl(data.url),
  });
  if (designs.isError)
    return (
      <p role="alert" className="mt-4 text-sm">
        No pudimos cargar los diseños del pedido.
      </p>
    );
  if (!designs.data?.length) return null;
  return (
    <section className="mt-6 rounded-xl border p-4">
      <h4 className="text-sm font-bold">Diseños personalizados</h4>
      {designs.data.map((d) => (
        <div key={`${d.id}:${d.side}`} className="mt-4 text-sm">
          <p className="break-all font-semibold">{d.file_name}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            {d.side === "back" ? "Espalda" : "Frente"} · Tamaño {d.width}% · Horizontal {d.x}% ·
            Vertical {d.y}%
          </p>
          {d.notes && <p className="mt-2 whitespace-pre-line">{d.notes}</p>}
          <button
            type="button"
            disabled={download.isPending}
            onClick={() => download.mutate({ data: { id: d.id, second: d.second } })}
            className="mt-3 underline underline-offset-4"
          >
            Preparar descarga de {d.file_name}
          </button>
        </div>
      ))}
      {download.isError && (
        <p role="alert" className="mt-3 text-sm">
          No pudimos preparar el archivo.
        </p>
      )}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded-full border px-5 py-3 text-sm"
        >
          Descargar diseño original (5 min) ↗
        </a>
      )}
    </section>
  );
}
