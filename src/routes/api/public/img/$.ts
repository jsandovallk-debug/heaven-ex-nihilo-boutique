import { createFileRoute } from "@tanstack/react-router";

// Serves product photos (public content) from the private product-images bucket.
export const Route = createFileRoute("/api/public/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!path || path.length > 300 || !/^[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp)$/i.test(path)) {
          return new Response("Not found", { status: 404 });
        }
        // The bucket has no visitor read rule: this route is the only way to fetch a photo,
        // one file at a time by its exact path, so nobody can list the bucket's contents.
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
