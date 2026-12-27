import { createFileRoute } from "@tanstack/react-router";

// Serves product photos (public content) from the private product-images bucket.
export const Route = createFileRoute("/api/public/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!path || path.length > 300 || path.includes("..")) {
          return new Response("Not found", { status: 404 });
        }
        const { publicClient } = await import("@/lib/catalog.server");
        const { data, error } = await publicClient().storage.from("product-images").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "Content-Type": data.type || "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
