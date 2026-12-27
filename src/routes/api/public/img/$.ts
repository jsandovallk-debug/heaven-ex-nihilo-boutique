import { createFileRoute } from "@tanstack/react-router";

// Serves the photos of visible garments and the store logo from the private product-images bucket.
export const Route = createFileRoute("/api/public/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!path || path.length > 300 || !/^[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp)$/i.test(path)) {
          return new Response("Not found", { status: 404 });
        }
        // Only files the storefront really shows are served: this check runs as a visitor, so
        // photos of hidden garments and any other file in the bucket stay private.
        const { isPublicImage } = await import("@/lib/catalog.server");
        if (!(await isPublicImage(path))) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("product-images").download(path);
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
