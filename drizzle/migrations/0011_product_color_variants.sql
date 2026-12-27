ALTER TABLE public.product_variants ADD COLUMN color text NOT NULL DEFAULT '', ADD COLUMN color_hex text NOT NULL DEFAULT '';
ALTER TABLE public.product_variants ADD CONSTRAINT variant_color_length CHECK (length(color)<=40), ADD CONSTRAINT variant_color_hex CHECK (color_hex='' OR color_hex ~ '^#[0-9A-Fa-f]{6}$');
ALTER TABLE public.product_images ADD COLUMN color text NOT NULL DEFAULT '';
ALTER TABLE public.product_images ADD CONSTRAINT image_color_length CHECK (length(color)<=40);