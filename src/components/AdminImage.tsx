import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * A stored photo inside the admin panel. Admins read the private bucket directly, so photos of
 * hidden garments and a logo that is not saved yet show here without being public.
 */
export function AdminImage({
  path,
  alt,
  className,
}: {
  path: string;
  alt: string;
  className?: string;
}) {
  const url = useQuery({
    queryKey: ["admin", "image", path],
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("product-images")
        .createSignedUrl(path, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
    staleTime: 50 * 60 * 1000,
  });
  if (!url.data) return null;
  return <img src={url.data} alt={alt} loading="lazy" className={className} />;
}
